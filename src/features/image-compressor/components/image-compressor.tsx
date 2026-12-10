'use client';

import { StepHeading } from '@/components/tools/step-heading';
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import imageCompression from 'browser-image-compression';
import { motion, AnimatePresence } from 'motion/react';
import Image from 'next/image';
import {
    UploadSimple,
    X,
    DownloadSimple,
    ArrowCounterClockwise,
    Archive,
    ArrowsLeftRight,
} from '@phosphor-icons/react/dist/ssr';
import JSZip from 'jszip';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { useLeaveGuard } from '@/lib/leave-guard';
import { CompareSlider } from '@/features/background-remover/components/compare-slider';
import { encodeMozjpeg } from '../lib/mozjpeg';
import { DownloadRows } from '@/components/tools/download-rows';
import { findQualityForTarget } from '../lib/target-size';
import { runPool } from '@/lib/pool';

type OutputChoice = 'same' | 'image/jpeg' | 'image/webp' | 'image/avif';
const CONCURRENT_JOBS = 2;
const RERUN_DELAY_MS = 300;
const DEFAULTS = { quality: 0.8, maxWidth: 1920, output: 'same' as const, targetKb: '' };
const EXTENSIONS: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
};

// The worker's default is cdn.jsdelivr.net. The URL must be absolute: the worker starts from a blob.
const encoderUrl = () =>
    new URL(
        new URL('browser-image-compression/dist/browser-image-compression.js', import.meta.url).href,
        window.location.href,
    ).href;

const downloadName = (image: { originalFile: File; compressedFile: File | null }) => {
    const base = image.originalFile.name.replace(/\.[^/.]+$/, '');
    const ext = EXTENSIONS[image.compressedFile?.type ?? ''] ?? image.originalFile.name.split('.').pop();
    return `compressed-${base}.${ext}`;
};

function formatSize(bytes: number) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

interface CompressedImage {
    id: string;
    originalFile: File;
    compressedFile: File | null;
    status: 'idle' | 'compressing' | 'done' | 'error';
    originalPreview: string;
    compressedPreview?: string;
    /** Set when a target size could not be reached. */
    note?: string;
    /** The settings this result was made with; a different current key means it needs another run. */
    appliedKey?: string;
}

export function ImageCompressor() {
    const [images, setImages] = useState<CompressedImage[]>([]);
    const [quality, setQuality] = useState(DEFAULTS.quality);
    const [maxWidth, setMaxWidth] = useState(DEFAULTS.maxWidth);
    const [outputChoice, setOutputChoice] = useState<OutputChoice>(DEFAULTS.output);
    const [targetKb, setTargetKb] = useState(DEFAULTS.targetKb);
    const [avifSupported, setAvifSupported] = useState(false);
    const [comparingId, setComparingId] = useState<string | null>(null);
    const isCompressing = images.some((img) => img.status === 'compressing');
    useLeaveGuard(isCompressing);

    const imagesRef = useRef(images);
    useEffect(() => {
        imagesRef.current = images;
    }, [images]);

    const onDrop = useCallback((acceptedFiles: File[], rejected: FileRejection[]) => {
        if (rejected.length > 0) {
            toast.error(`${rejected.length} file(s) skipped: only JPG, PNG and WebP are supported`);
        }
        const newImages = acceptedFiles.map((file) => ({
            id: crypto.randomUUID(),
            originalFile: file,
            compressedFile: null,
            status: 'idle' as const,
            originalPreview: URL.createObjectURL(file),
        }));
        setImages((prev) => [...prev, ...newImages]);
    }, []);

    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        accept: {
            'image/jpeg': ['.jpg', '.jpeg'],
            'image/png': ['.png'],
            'image/webp': ['.webp'],
        },
        noClick: true, // We handle clicks manually to allow specific buttons
    });

    // Revoke previews only on unmount; removal revokes its own preview.
    useEffect(() => {
        return () => {
            imagesRef.current.forEach((img) => {
                URL.revokeObjectURL(img.originalPreview);
                if (img.compressedPreview) URL.revokeObjectURL(img.compressedPreview);
            });
        };
    }, []);

    // Browsers that cannot encode AVIF hand back a PNG instead, so only offer it when it works.
    useEffect(() => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        canvas.toBlob((blob) => setAvifSupported(blob?.type === 'image/avif'), 'image/avif');
    }, []);

    const settingsKey = `${quality}|${maxWidth}|${outputChoice}|${targetKb}`;

    const compressImage = useCallback(
        async (image: CompressedImage, key: string) => {
            const type = outputChoice === 'same' ? image.originalFile.type : outputChoice;
            const browserEncode = (quality: number) =>
                // No maxSizeMB: a size cap would silently override the chosen quality. A target size is searched below.
                imageCompression(image.originalFile, {
                    maxWidthOrHeight: maxWidth,
                    useWebWorker: true,
                    libURL: encoderUrl(),
                    initialQuality: quality,
                    fileType: type,
                });
            // A downloaded MozJPEG makes smaller JPEGs at the same picture quality; the browser's encoder is the fallback.
            const encode = async (quality: number) => {
                if (type !== 'image/jpeg') return browserEncode(quality);
                try {
                    return await encodeMozjpeg(image.originalFile, maxWidth, quality);
                } catch (error) {
                    console.warn('MozJPEG unavailable, using the browser encoder:', error);
                    return browserEncode(quality);
                }
            };
            const targetBytes = Number(targetKb) * 1024;

            try {
                let result: File;
                let note: string | undefined;
                if (targetBytes > 0 && type !== 'image/png') {
                    const tries = new Map<number, File>();
                    const outcome = await findQualityForTarget(async (quality) => {
                        const file = await encode(quality);
                        tries.set(quality, file);
                        return file.size;
                    }, targetBytes);
                    result = tries.get(outcome.quality) ?? (await encode(outcome.quality));
                    if (!outcome.reached) note = `Smallest we could reach: ${formatSize(result.size)}`;
                } else {
                    result = await encode(quality);
                }
                // Never hand back a bigger file than the user started with, unless they asked for another format.
                const keepOriginal = type === image.originalFile.type && result.size >= image.originalFile.size;
                const compressedFile = keepOriginal ? image.originalFile : result;
                const compressedPreview = keepOriginal ? undefined : URL.createObjectURL(compressedFile);

                setImages((prev) =>
                    prev.map((img) => {
                        if (img.id !== image.id) return img;
                        if (img.compressedPreview) URL.revokeObjectURL(img.compressedPreview);
                        return { ...img, status: 'done', compressedFile, compressedPreview, note, appliedKey: key };
                    }),
                );
            } catch (error) {
                console.error('Compression failed:', error);
                toast.error(`Could not compress ${image.originalFile.name}`);
                setImages((prev) =>
                    prev.map((img) => (img.id === image.id ? { ...img, status: 'error', appliedKey: key } : img)),
                );
            }
        },
        [outputChoice, maxWidth, quality, targetKb],
    );

    // Compress as soon as a file is added, and again (after a short pause) when a setting changes.
    useEffect(() => {
        const pending = images.filter((img) => img.status !== 'compressing' && img.appliedKey !== settingsKey);
        if (pending.length === 0) return;
        const timer = setTimeout(() => {
            const ids = new Set(pending.map((img) => img.id));
            setImages((prev) => prev.map((img) => (ids.has(img.id) ? { ...img, status: 'compressing' } : img)));
            void runPool(pending, CONCURRENT_JOBS, (img) => compressImage(img, settingsKey));
        }, RERUN_DELAY_MS);
        return () => clearTimeout(timer);
    }, [images, settingsKey, compressImage]);

    // Clearing the applied key makes the next pass pick the image up again.
    const retryImage = (id: string) =>
        setImages((prev) =>
            prev.map((img) => (img.id === id ? { ...img, status: 'idle', appliedKey: undefined } : img)),
        );

    const resetSettings = () => {
        setQuality(DEFAULTS.quality);
        setMaxWidth(DEFAULTS.maxWidth);
        setOutputChoice(DEFAULTS.output);
        setTargetKb(DEFAULTS.targetKb);
    };

    const removeImage = (id: string) => {
        const target = images.find((img) => img.id === id);
        if (target) {
            URL.revokeObjectURL(target.originalPreview);
            if (target.compressedPreview) URL.revokeObjectURL(target.compressedPreview);
        }
        setImages((prev) => prev.filter((img) => img.id !== id));
    };

    const downloadImage = (image: CompressedImage) => {
        if (!image.compressedFile) return;
        const url = URL.createObjectURL(image.compressedFile);
        const link = document.createElement('a');
        link.href = url;
        link.download = downloadName(image);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const downloadAllZip = async () => {
        const zip = new JSZip();
        const folder = zip.folder('compressed-images');
        const used = new Set<string>();

        images.forEach((img) => {
            if (!img.compressedFile || !folder) return;
            let name = downloadName(img);
            for (let n = 1; used.has(name); n++) {
                name = `${n}-${downloadName(img)}`;
            }
            used.add(name);
            folder.file(name, img.compressedFile);
        });

        try {
            const content = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(content);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'images.zip';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (error) {
            console.error('ZIP failed:', error);
            toast.error('Could not create the ZIP file');
        }
    };

    const targetActive = Number(targetKb) > 0;
    const doneImages = useMemo(() => images.filter((img) => img.status === 'done'), [images]);
    const settingsChanged =
        quality !== DEFAULTS.quality ||
        maxWidth !== DEFAULTS.maxWidth ||
        outputChoice !== DEFAULTS.output ||
        targetKb !== DEFAULTS.targetKb;

    return (
        <div className="w-full" {...getRootProps()}>
            <input {...getInputProps()} />

            {images.length === 0 ? (
                /* Empty State - Dropzone */
                <div className="space-y-4">
                    <div
                        onClick={open}
                        className={cn(
                            'dropzone cursor-pointer p-8 sm:p-16',
                            isDragActive && 'border-primary bg-primary-50',
                        )}
                    >
                        <div className="flex flex-col items-center justify-center gap-4 text-center">
                            <UploadSimple className="h-8 w-8 text-brand" weight="bold" />
                            <div className="space-y-2">
                                <p className="text-xl font-semibold text-ink">
                                    {isDragActive ? 'Drop images now' : 'Click to upload or drag and drop'}
                                </p>
                                <p className="text-gray-600">JPG, PNG or WebP</p>
                            </div>
                        </div>
                    </div>
                    <DriveLinkImport onFile={(file) => onDrop([file], [])} />
                </div>
            ) : (
                /* Active State - File List */
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column: List */}
                    <div className="col-span-1 lg:col-span-2 space-y-6">
                        <StepHeading step={1}>Images</StepHeading>
                        <div className="flex items-center justify-between">
                            <Button onClick={open} variant="outline" className="gap-2">
                                <UploadSimple className="w-4 h-4" weight="bold" />
                                Add more images
                            </Button>

                            <span className="text-sm text-gray-600">
                                {images.filter((img) => img.status === 'done').length} / {images.length} compressed
                            </span>
                        </div>

                        <AnimatePresence mode="popLayout">
                            <div className="space-y-4">
                                {images.map((img) => (
                                    <motion.div
                                        key={img.id}
                                        layout
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="group relative panel p-4 flex flex-col sm:flex-row sm:flex-wrap items-center gap-4 overflow-hidden"
                                    >
                                        {/* Preview */}
                                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                                            <Image
                                                src={img.originalPreview}
                                                alt={`Preview of ${img.originalFile.name}`}
                                                fill
                                                className="object-cover"
                                                unoptimized
                                            />
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1 min-w-0 space-y-1 text-center sm:text-left">
                                            <p className="font-medium truncate text-ink">{img.originalFile.name}</p>
                                            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-gray-600 sm:justify-start">
                                                <span className="font-mono">{formatSize(img.originalFile.size)}</span>
                                                {img.compressedFile && (
                                                    <>
                                                        <span aria-hidden="true" className="text-gray-400">
                                                            to
                                                        </span>
                                                        <span className="font-mono font-medium text-ink">
                                                            {formatSize(img.compressedFile.size)}
                                                        </span>
                                                        {img.compressedFile === img.originalFile ? (
                                                            <span className="font-medium text-affirm">
                                                                Already optimal
                                                            </span>
                                                        ) : (
                                                            <span className="font-mono font-medium text-affirm">
                                                                {`-${Math.round((1 - img.compressedFile.size / img.originalFile.size) * 100)}%`}
                                                            </span>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                            <div className="pt-1">
                                                {img.status === 'error' && (
                                                    <span className="text-error-600 text-xs">Failed</span>
                                                )}
                                                {img.status === 'compressing' && (
                                                    <span className="text-primary-700 text-xs">Compressing...</span>
                                                )}
                                                {img.note && <span className="text-xs text-gray-600">{img.note}</span>}
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-2">
                                            {img.status === 'error' && (
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    onClick={() => retryImage(img.id)}
                                                >
                                                    Try again
                                                </Button>
                                            )}

                                            {img.compressedPreview && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    aria-pressed={comparingId === img.id}
                                                    onClick={() =>
                                                        setComparingId(comparingId === img.id ? null : img.id)
                                                    }
                                                >
                                                    <ArrowsLeftRight className="mr-1 h-4 w-4" weight="bold" />
                                                    Compare
                                                </Button>
                                            )}

                                            {img.status === 'done' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => downloadImage(img)}
                                                    aria-label={`Download ${img.originalFile.name}`}
                                                >
                                                    <DownloadSimple className="w-4 h-4" weight="bold" />
                                                </Button>
                                            )}

                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    removeImage(img.id);
                                                }}
                                                className="text-gray-500 hover:text-error-600 hover:bg-error-50"
                                                aria-label={`Remove ${img.originalFile.name}`}
                                            >
                                                <X className="w-4 h-4" weight="bold" />
                                            </Button>
                                        </div>

                                        {comparingId === img.id && img.compressedPreview && (
                                            <div className="relative order-last h-64 w-full overflow-hidden rounded-xl border border-gray-200 sm:basis-full">
                                                <CompareSlider
                                                    original={img.originalPreview}
                                                    modified={img.compressedPreview}
                                                />
                                            </div>
                                        )}
                                    </motion.div>
                                ))}
                            </div>
                        </AnimatePresence>
                    </div>

                    {/* Right Column: Sidebar */}
                    <div className="col-span-1">
                        <div className="panel p-6 space-y-6 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                            <StepHeading step={2}>Compression settings</StepHeading>

                            <div className="space-y-6">
                                <div className="space-y-3">
                                    <div className="flex justify-between">
                                        <Label id="compress-quality-label" className="text-gray-700">
                                            Quality
                                        </Label>
                                        <span className="font-mono text-sm text-ink">{Math.round(quality * 100)}%</span>
                                    </div>
                                    <Slider
                                        aria-labelledby="compress-quality-label"
                                        min={0.1}
                                        max={1}
                                        step={0.05}
                                        value={[quality]}
                                        disabled={targetActive}
                                        onValueChange={([value]) => setQuality(value)}
                                    />
                                    <p className="text-xs text-gray-500">
                                        {targetActive
                                            ? 'Off while a target size is set'
                                            : 'Lower quality gives smaller files; PNG reduces colours'}
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    <div className="flex justify-between">
                                        <Label id="compress-max-width-label" className="text-gray-700">
                                            Max width / height
                                        </Label>
                                        <span className="font-mono text-sm text-ink">{maxWidth}px</span>
                                    </div>
                                    <Slider
                                        aria-labelledby="compress-max-width-label"
                                        min={500}
                                        max={3840}
                                        step={20}
                                        value={[maxWidth]}
                                        onValueChange={([value]) => setMaxWidth(value)}
                                    />
                                    <p className="text-xs text-gray-500">
                                        Downscales images whose longest side is larger than this
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <Label htmlFor="compress-output" className="text-gray-700">
                                    Output format
                                </Label>
                                <select
                                    id="compress-output"
                                    value={outputChoice}
                                    onChange={(e) => setOutputChoice(e.target.value as OutputChoice)}
                                    className="h-11 w-full rounded-lg border border-gray-200 bg-surface px-3 text-sm text-ink"
                                >
                                    <option value="same">Same as input</option>
                                    <option value="image/jpeg">JPEG</option>
                                    <option value="image/webp">WebP</option>
                                    {avifSupported && <option value="image/avif">AVIF</option>}
                                </select>
                                {outputChoice === 'image/jpeg' &&
                                    images.some((i) => i.originalFile.type !== 'image/jpeg') && (
                                        <p className="text-xs text-gray-500">
                                            JPEG has no transparency: see-through areas of PNG and WebP files turn
                                            black. Choose WebP to keep them.
                                        </p>
                                    )}
                                {(outputChoice === 'image/jpeg' ||
                                    (outputChoice === 'same' &&
                                        images.some((i) => i.originalFile.type === 'image/jpeg'))) && (
                                    <DownloadRows ids={['mozjpeg']} compact />
                                )}
                            </div>

                            <details className="group/adv space-y-3">
                                <summary className="cursor-pointer text-sm font-medium text-gray-700">Advanced</summary>
                                <div className="space-y-2 pt-3">
                                    <Label htmlFor="compress-target" className="text-gray-700">
                                        Target size (KB)
                                    </Label>
                                    <input
                                        id="compress-target"
                                        type="number"
                                        inputMode="numeric"
                                        min="1"
                                        placeholder="Off"
                                        value={targetKb}
                                        onChange={(e) => setTargetKb(e.target.value)}
                                        className="h-11 w-full rounded-lg border border-gray-200 bg-surface px-3 text-sm text-ink"
                                    />
                                    <p className="text-xs text-gray-500">
                                        Finds the best quality that fits each file under this size. Not available for
                                        PNG output, which is lossless.
                                    </p>
                                </div>
                            </details>

                            <div className="pt-6 border-t border-gray-200 space-y-3">
                                {doneImages.length === 1 && images.length === 1 ? (
                                    <Button
                                        className="w-full text-base"
                                        size="lg"
                                        onClick={() => downloadImage(doneImages[0])}
                                    >
                                        <DownloadSimple className="mr-2 h-4 w-4" weight="bold" />
                                        Download
                                    </Button>
                                ) : (
                                    <Button
                                        className="w-full text-base"
                                        size="lg"
                                        onClick={downloadAllZip}
                                        disabled={doneImages.length === 0}
                                    >
                                        <Archive weight="bold" className="mr-2 h-4 w-4" />
                                        Download all (ZIP)
                                    </Button>
                                )}
                                {isCompressing && (
                                    <p role="status" className="text-center text-xs text-gray-600">
                                        Compressing…
                                    </p>
                                )}
                                {settingsChanged && (
                                    <Button variant="ghost" className="w-full text-gray-700" onClick={resetSettings}>
                                        <ArrowCounterClockwise className="mr-2 h-4 w-4" weight="bold" />
                                        Reset to defaults
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
