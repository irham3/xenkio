'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { Fold, FoldBody } from '@/components/shared/fold';
import { CompressorScene } from './compressor-scene';
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useDropzone, type FileRejection } from '@/lib/file-drop';
import imageCompression from 'browser-image-compression';
import { motion, AnimatePresence } from 'motion/react';
import { X, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import JSZip from 'jszip';
import { toast } from 'sonner';
import { FilePreview } from '@/components/tools/file-preview';
import { Slider } from '@/components/ui/slider';
import { useLeaveGuard } from '@/lib/leave-guard';
import { CompareView } from '@/components/tools/compare-view';
import { encodeMozjpeg } from '../lib/mozjpeg';
import { DownloadRows } from '@/components/tools/download-rows';
import { BYTES_PER_KB, fitTarget } from '../lib/target-size';
import { runPool } from '@/lib/pool';

type OutputChoice = 'same' | 'image/jpeg' | 'image/webp' | 'image/avif';
const CONCURRENT_JOBS = 2;
const RERUN_DELAY_MS = 300;
const DEFAULTS = { quality: 0.8, maxWidth: 1920 };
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

/** Longest side of an image in pixels, as the browser shows it. */
async function longestSide(file: File): Promise<number> {
    const bitmap = await createImageBitmap(file);
    const side = Math.max(bitmap.width, bitmap.height);
    bitmap.close();
    return side;
}

interface ImageCompressorProps {
    /** Target size in KB to start with. JPEG output comes with it, because PNG cannot aim at a size. */
    presetKb?: number;
}

export function ImageCompressor({ presetKb }: ImageCompressorProps) {
    const defaultTarget = presetKb ? String(presetKb) : '';
    const defaultOutput: OutputChoice = presetKb ? 'image/jpeg' : 'same';
    const [images, setImages] = useState<CompressedImage[]>([]);
    const [quality, setQuality] = useState(DEFAULTS.quality);
    const [maxWidth, setMaxWidth] = useState(DEFAULTS.maxWidth);
    const [outputChoice, setOutputChoice] = useState<OutputChoice>(defaultOutput);
    const [targetKb, setTargetKb] = useState(defaultTarget);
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

    const dropzone = useDropzone({
        onDrop,
        accept: {
            'image/jpeg': ['.jpg', '.jpeg'],
            'image/png': ['.png'],
            'image/webp': ['.webp'],
        },
        noClick: true, // We handle clicks manually to allow specific buttons
    });
    const { getRootProps } = dropzone;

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
            const browserEncode = (quality: number, maxSide: number) =>
                // No maxSizeMB: a size cap would silently override the chosen quality. A target size is searched below.
                imageCompression(image.originalFile, {
                    maxWidthOrHeight: maxSide,
                    useWebWorker: true,
                    libURL: encoderUrl(),
                    initialQuality: quality,
                    fileType: type,
                });
            // A downloaded MozJPEG makes smaller JPEGs at the same picture quality; the browser's encoder is the fallback.
            const encode = async (quality: number, maxSide: number) => {
                if (type !== 'image/jpeg') return browserEncode(quality, maxSide);
                try {
                    return await encodeMozjpeg(image.originalFile, maxSide, quality);
                } catch (error) {
                    console.warn('MozJPEG unavailable, using the browser encoder:', error);
                    return browserEncode(quality, maxSide);
                }
            };
            const targetBytes = Number(targetKb) * BYTES_PER_KB;

            try {
                let result: File;
                let note: string | undefined;
                if (targetBytes > 0 && type !== 'image/png') {
                    const tries = new Map<string, File>();
                    const startSide = Math.min(maxWidth, await longestSide(image.originalFile));
                    const outcome = await fitTarget(
                        async (quality, maxSide) => {
                            const file = await encode(quality, maxSide);
                            tries.set(`${quality}:${maxSide}`, file);
                            return file.size;
                        },
                        targetBytes,
                        startSide,
                    );
                    result =
                        tries.get(`${outcome.quality}:${outcome.maxSide}`) ??
                        (await encode(outcome.quality, outcome.maxSide));
                    if (!outcome.reached) note = `Smallest we could reach: ${formatSize(result.size)}`;
                    else if (outcome.maxSide < startSide) note = `Scaled to ${outcome.maxSide} px to fit`;
                } else {
                    result = await encode(quality, maxWidth);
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
        setOutputChoice(defaultOutput);
        setTargetKb(defaultTarget);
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

    const [compared, setCompared] = useState<ReadonlySet<string>>(new Set());
    const toggleCompare = (id: string) => {
        setCompared((prev) => new Set(prev).add(id));
        setComparingId((current) => (current === id ? null : id));
    };

    const targetActive = Number(targetKb) > 0;
    const doneImages = useMemo(() => images.filter((img) => img.status === 'done'), [images]);
    const settingsChanged =
        quality !== DEFAULTS.quality ||
        maxWidth !== DEFAULTS.maxWidth ||
        outputChoice !== defaultOutput ||
        targetKb !== defaultTarget;

    const single = images.length === 1 ? images[0] : null;
    const before = doneImages.reduce((sum, img) => sum + img.originalFile.size, 0);
    const after = doneImages.reduce((sum, img) => sum + (img.compressedFile?.size ?? 0), 0);
    const counted = `${doneImages.length} of ${images.length} compressed`;
    let summary = counted;
    if (images.length > 0 && doneImages.length === images.length) {
        summary =
            after < before
                ? `${formatSize(before)} became ${formatSize(after)}`
                : `${formatSize(before)} is already as small as these settings make it`;
    }

    return (
        <div className="w-full" {...(images.length > 0 ? getRootProps() : {})}>
            {images.length === 0 ? (
                /* Empty State - Dropzone */
                <StartSheet
                    dropzone={dropzone}
                    title="Drop photos here"
                    hint="JPG, PNG or WebP, as many as you like"
                    action="Choose photos"
                    onFiles={(files) => onDrop(files, [])}
                    sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                    scene={<CompressorScene />}
                />
            ) : (
                <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                    <div className="tool-stage min-w-0 space-y-4">
                        <p className="text-2xl font-semibold text-pretty text-ink" aria-live="polite">
                            {summary}
                        </p>

                        {single && (
                            <CompareView
                                before={single.originalPreview}
                                after={single.compressedPreview ?? single.originalPreview}
                                zoom="fit"
                                beforeAlt={single.originalFile.name}
                                afterAlt={`${single.originalFile.name}, compressed`}
                                beforeLabel="Original"
                                afterLabel="Compressed"
                            />
                        )}

                        <ul className="divide-y divide-dashed divide-gray-300 border-y border-dashed border-gray-300">
                            <AnimatePresence mode="popLayout">
                                {images.map((img) => (
                                    <motion.li
                                        key={img.id}
                                        layout
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
                                    >
                                        <FilePreview
                                            file={img.originalFile}
                                            name={img.originalFile.name}
                                            className="size-20 rounded-lg"
                                        />

                                        <div className="min-w-32 flex-1">
                                            <p className="truncate font-medium text-ink">{img.originalFile.name}</p>
                                            <p className="text-[0.9375rem] text-gray-600 tabular-nums">
                                                {formatSize(img.originalFile.size)}
                                                {img.compressedFile && (
                                                    <>
                                                        {' '}
                                                        to{' '}
                                                        <span className="font-semibold text-ink">
                                                            {formatSize(img.compressedFile.size)}
                                                        </span>{' '}
                                                        <span className="font-medium text-affirm">
                                                            {img.compressedFile === img.originalFile
                                                                ? 'Already optimal'
                                                                : `-${Math.round((1 - img.compressedFile.size / img.originalFile.size) * 100)}%`}
                                                        </span>
                                                    </>
                                                )}
                                            </p>
                                            {img.status === 'error' && <p className="text-error-600">Failed</p>}
                                            {img.status === 'compressing' && (
                                                <p className="text-primary-800">Compressing…</p>
                                            )}
                                            {img.note && <p className="text-[0.9375rem] text-gray-600">{img.note}</p>}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-4">
                                            {img.status === 'error' && (
                                                <button
                                                    type="button"
                                                    className="link-action"
                                                    onClick={() => retryImage(img.id)}
                                                >
                                                    Try again
                                                </button>
                                            )}

                                            {!single && img.compressedPreview && (
                                                <button
                                                    type="button"
                                                    className="link-action"
                                                    aria-expanded={comparingId === img.id}
                                                    onClick={() => toggleCompare(img.id)}
                                                >
                                                    Compare
                                                </button>
                                            )}

                                            {!single && img.status === 'done' && (
                                                <button
                                                    type="button"
                                                    className="link-action"
                                                    onClick={() => downloadImage(img)}
                                                    aria-label={`Download ${img.originalFile.name}`}
                                                >
                                                    Download
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                className="grid size-11 place-items-center rounded-full text-error-600 hover:bg-error-50"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    removeImage(img.id);
                                                }}
                                                aria-label={`Remove ${img.originalFile.name}`}
                                            >
                                                <X className="size-4" weight="bold" />
                                            </button>
                                        </div>

                                        {!single && img.compressedPreview && (
                                            <div className="basis-full">
                                                <FoldBody open={comparingId === img.id}>
                                                    {compared.has(img.id) && (
                                                        <CompareView
                                                            before={img.originalPreview}
                                                            after={img.compressedPreview}
                                                            zoom="fit"
                                                            beforeAlt={img.originalFile.name}
                                                            afterAlt={`${img.originalFile.name}, compressed`}
                                                            beforeLabel="Original"
                                                            afterLabel="Compressed"
                                                        />
                                                    )}
                                                </FoldBody>
                                            </div>
                                        )}
                                    </motion.li>
                                ))}
                            </AnimatePresence>
                        </ul>

                        {/* The sheet takes drops too, so this one must not pass them on and add them twice */}
                        <div onDrop={(event) => event.stopPropagation()}>
                            <AddFiles
                                dropzone={dropzone}
                                label="Add more images"
                                drive={{ onFiles: (files) => onDrop(files, []) }}
                            />
                        </div>
                    </div>

                    <div className="tool-side min-w-0 space-y-6">
                        <h2 className="text-xl font-semibold text-ink">Compression settings</h2>

                        <div className="space-y-2">
                            <div className="flex justify-between gap-3 text-ink">
                                <span id="compress-quality-label" className="font-medium">
                                    Quality
                                </span>
                                <span className="tabular-nums">{Math.round(quality * 100)}%</span>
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
                            <p className="text-[0.9375rem] text-gray-600">
                                {targetActive
                                    ? 'Off while a target size is set'
                                    : 'Lower quality gives smaller files; PNG reduces colours'}
                            </p>
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between gap-3 text-ink">
                                <span id="compress-max-width-label" className="font-medium">
                                    Max width / height
                                </span>
                                <span className="tabular-nums">{maxWidth} px</span>
                            </div>
                            <Slider
                                aria-labelledby="compress-max-width-label"
                                min={500}
                                max={3840}
                                step={20}
                                value={[maxWidth]}
                                onValueChange={([value]) => setMaxWidth(value)}
                            />
                            <p className="text-[0.9375rem] text-gray-600">
                                Downscales images whose longest side is larger than this
                            </p>
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="compress-output" className="block font-medium text-ink">
                                Output format
                            </label>
                            <select
                                id="compress-output"
                                value={outputChoice}
                                onChange={(e) => setOutputChoice(e.target.value as OutputChoice)}
                                className="field"
                            >
                                <option value="same">Same as input</option>
                                <option value="image/jpeg">JPEG</option>
                                <option value="image/webp">WebP</option>
                                {avifSupported && <option value="image/avif">AVIF</option>}
                            </select>
                            {outputChoice === 'image/jpeg' &&
                                images.some((i) => i.originalFile.type !== 'image/jpeg') && (
                                    <p className="text-[0.9375rem] text-gray-600">
                                        JPEG has no transparency: see-through areas of PNG and WebP files turn white.
                                        Choose WebP to keep them
                                    </p>
                                )}
                            {(outputChoice === 'image/jpeg' ||
                                (outputChoice === 'same' &&
                                    images.some((i) => i.originalFile.type === 'image/jpeg'))) && (
                                <DownloadRows ids={['mozjpeg']} compact />
                            )}
                        </div>

                        <Fold label="Advanced" defaultOpen={presetKb !== undefined}>
                            <div className="space-y-2 pb-4">
                                <label htmlFor="compress-target" className="block font-medium text-ink">
                                    Target size (KB)
                                </label>
                                <input
                                    id="compress-target"
                                    type="number"
                                    inputMode="numeric"
                                    min="1"
                                    placeholder="Off"
                                    value={targetKb}
                                    onChange={(e) => setTargetKb(e.target.value)}
                                    className="field"
                                />
                                <p className="text-[0.9375rem] text-gray-600">
                                    Finds the best quality that fits each file under this size, and scales the picture
                                    down if it has to. Not available for PNG output, which is lossless
                                </p>
                            </div>
                        </Fold>

                        <div className="tool-action flex flex-col items-start gap-2">
                            {images.length === 1 ? (
                                <button
                                    type="button"
                                    className="btn-primary"
                                    onClick={() => downloadImage(doneImages[0])}
                                    disabled={doneImages.length === 0}
                                >
                                    <DownloadSimple className="size-4" weight="bold" />
                                    Download
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="btn-primary"
                                    onClick={downloadAllZip}
                                    disabled={doneImages.length === 0}
                                >
                                    <DownloadSimple className="size-4" weight="bold" />
                                    Download all (ZIP)
                                </button>
                            )}
                            {isCompressing && (
                                <p role="status" className="text-gray-600">
                                    Compressing…
                                </p>
                            )}
                            {settingsChanged && (
                                <button type="button" className="link-action" onClick={resetSettings}>
                                    Reset to defaults
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
