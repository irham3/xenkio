'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useDropzone, type FileRejection } from '@/lib/file-drop';
import { toast } from 'sonner';
import { ConversionOptions, ImageFile, ImageFormat } from '@/features/image-converter/types';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ImageConverterScene, type FormatPair } from '@/features/image-converter/components/image-converter-scene';
import { ImageGrid } from '@/features/image-converter/components/image-grid';
import { ImageSettings } from '@/features/image-converter/components/image-settings';
import { OutputFiles } from '@/components/tools/output-files';
import type { BatchEntry } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
import { DownloadRows } from '@/components/tools/download-rows';
import { assertDownloaded, downloads, MissingDownloadError } from '@/lib/downloads';
import { codecFormat, decodeToPng, encodeWithCodec } from '@/features/image-converter/utils/wasm-codec';

const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const MAX_CANVAS_PIXELS = 100_000_000;
const MAX_CANVAS_SIDE = 16384;

const canDecode = (file: File) =>
    createImageBitmap(file).then(
        (bitmap) => {
            bitmap.close();
            return true;
        },
        () => false,
    );

interface ImageConverterClientProps {
    initialFormat?: ImageFormat;
    /** The two formats a format page is about, named on its start sheet. */
    pair?: FormatPair;
}

export function ImageConverterClient({ initialFormat = 'jpeg', pair }: ImageConverterClientProps) {
    const [images, setImages] = useState<ImageFile[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    /** "2.4 MB became 310 KB", until a setting or the files change. */
    const [gain, setGain] = useState<string | null>(null);
    const [outputs, setOutputs] = useState<BatchEntry[]>([]);
    useLeaveGuard(isProcessing);
    // Files that need a codec wait here and open by themselves once it is saved
    const [unopened, setUnopened] = useState<File[]>([]);
    const unopenedRef = useRef<File[]>([]);
    const [options, setOptions] = useState<ConversionOptions>({
        targetFormat: initialFormat,
        quality: 0.9,
        maintainAspectRatio: true,
    });

    // Use a ref to keep track of images for cleanup on unmount
    const imagesRef = useRef<ImageFile[]>([]);

    // Update ref whenever images change
    useEffect(() => {
        imagesRef.current = images;
    }, [images]);

    // Cleanup on unmount only
    useEffect(() => {
        return () => {
            imagesRef.current.forEach((img) => {
                if (img.preview) URL.revokeObjectURL(img.preview);
                if (img.convertedUrl) URL.revokeObjectURL(img.convertedUrl);
            });
        };
    }, []);

    const loadImageInfo = async (file: File): Promise<ImageFile> => {
        const lowerName = file.name.toLowerCase();
        const isHeic = file.type === 'image/heic' || file.type === 'image/heif' || /\.(heic|heif)$/.test(lowerName);
        const isTiff = file.type === 'image/tiff' || /\.tiff?$/.test(lowerName);
        // AVIF and JPEG XL go to our codec only when the browser cannot open them itself
        const codec = codecFormat(file.name);
        const needsCodec = codec !== null && !(await canDecode(file));
        // HEIC and TIFF cannot be decoded by most browsers; decode them to a lossless preview first
        if (isHeic || isTiff || needsCodec) {
            try {
                let finalBlob: Blob;
                if (needsCodec) {
                    finalBlob = await decodeToPng(codec, file);
                } else if (isHeic) {
                    const heic2any = (await import('heic2any')).default;
                    const convertedBlob = await heic2any({ blob: file, toType: 'image/png' });
                    // If it returns an array (multiple images), take the first one
                    finalBlob = Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob;
                } else {
                    const { decodeTiffToPng } = await import('@/features/image-converter/utils/conversion-utils');
                    finalBlob = await decodeTiffToPng(file);
                }
                const url = URL.createObjectURL(finalBlob);

                return new Promise((resolve, reject) => {
                    const img = document.createElement('img');
                    img.onload = () => {
                        resolve({
                            id: crypto.randomUUID(),
                            file: file, // Keep original file ref
                            name: file.name,
                            size: file.size,
                            preview: url,
                            width: img.naturalWidth,
                            height: img.naturalHeight,
                            status: 'idle',
                        });
                    };
                    img.onerror = () => {
                        URL.revokeObjectURL(url);
                        reject(new Error('Failed to load decoded image'));
                    };
                    img.src = url;
                });
            } catch (err) {
                if (err instanceof MissingDownloadError) throw err;
                console.error('Image decoding failed', err);
                throw new Error(`Failed to process ${file.name}: ${err instanceof Error ? err.message : String(err)}`);
            }
        }

        // Standard image loading
        return new Promise((resolve, reject) => {
            const img = document.createElement('img');
            const url = URL.createObjectURL(file);

            img.onload = () => {
                resolve({
                    id: crypto.randomUUID(),
                    file,
                    name: file.name,
                    size: file.size,
                    preview: url,
                    width: img.naturalWidth,
                    height: img.naturalHeight,
                    status: 'idle',
                });
            };

            img.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new Error(`Failed to load image: ${file.name}`));
            };

            img.src = url;
        });
    };

    const onDrop = useCallback(async (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
        const validImages: ImageFile[] = [];
        const failedFiles: string[] = rejectedFiles.map((r) => r.file.name);
        const waiting: File[] = [];

        for (const file of acceptedFiles) {
            try {
                const imageInfo = await loadImageInfo(file);
                validImages.push(imageInfo);
            } catch (err) {
                if (err instanceof MissingDownloadError) {
                    waiting.push(file);
                    continue;
                }
                console.warn(`Failed to load image: ${file.name}`, err);
                failedFiles.push(file.name);
            }
        }

        if (waiting.length > 0) {
            unopenedRef.current = [...unopenedRef.current, ...waiting];
            setUnopened(unopenedRef.current);
        }

        if (failedFiles.length > 0) {
            toast.error(`Failed to load: ${failedFiles.join(', ')}`);
        }

        if (validImages.length > 0) {
            setGain(null);
            setImages((prev) => [...prev, ...validImages]);
        }
    }, []);

    useEffect(
        () =>
            downloads.subscribe(() => {
                const { items } = downloads.getSnapshot();
                const isReady = (file: File) => items[codecFormat(file.name) ?? '']?.status === 'saved';
                const ready = unopenedRef.current.filter(isReady);
                if (ready.length === 0) return;
                unopenedRef.current = unopenedRef.current.filter((file) => !isReady(file));
                setUnopened(unopenedRef.current);
                void onDrop(ready, []);
            }),
        [onDrop],
    );

    const dropzone = useDropzone({
        onDrop,
        accept: {
            'image/*': [
                '.jpg',
                '.jpeg',
                '.png',
                '.webp',
                '.gif',
                '.bmp',
                '.ico',
                '.svg',
                '.tiff',
                '.tif',
                '.avif',
                '.jxl',
                '.heic',
                '.heif',
            ],
        },
        noClick: images.length > 0,
    });

    const { getRootProps } = dropzone;

    const removeImage = (id: string) => {
        setGain(null);
        setImages((prev) => {
            const newImages = prev.filter((img) => img.id !== id);
            const removed = prev.find((img) => img.id === id);
            if (removed) {
                if (removed.preview) URL.revokeObjectURL(removed.preview);
                if (removed.convertedUrl) URL.revokeObjectURL(removed.convertedUrl);
            }
            return newImages;
        });
    };

    const convertImage = async (image: ImageFile): Promise<{ blob: Blob; extension: string }> => {
        // Dynamically import conversion utils to keep initial bundle small
        const { convertToBmp, convertToIco, convertToTiff, convertToGif, convertToSvg } =
            await import('@/features/image-converter/utils/conversion-utils');

        const img = document.createElement('img');
        await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('Failed to load image for conversion'));
            img.src = image.preview;
        });

        const canvas = document.createElement('canvas');
        // SVGs without intrinsic size report 0; fall back to a sensible raster size
        canvas.width = img.naturalWidth || 1024;
        canvas.height = img.naturalHeight || 1024;
        // Tracing runs on the main thread and its cost grows with pixels; 2 MP gives the same vector shapes.
        // Other formats are only shrunk when the source is past what a browser canvas can hold.
        const pixelBudget = options.targetFormat === 'svg' ? 2_000_000 : MAX_CANVAS_PIXELS;
        const traceShrink = Math.min(
            1,
            Math.sqrt(pixelBudget / (canvas.width * canvas.height)),
            MAX_CANVAS_SIDE / Math.max(canvas.width, canvas.height),
        );
        if (traceShrink < 1) {
            canvas.width = Math.max(1, Math.round(canvas.width * traceShrink));
            canvas.height = Math.max(1, Math.round(canvas.height * traceShrink));
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not get canvas context');

        const { targetFormat, quality } = options;
        // These formats have no (usable) alpha channel: flatten onto white instead of black
        if (targetFormat === 'jpeg' || targetFormat === 'bmp' || targetFormat === 'gif') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const encode = (mimeType: string, label: string) =>
            new Promise<Blob>((resolve, reject) => {
                canvas.toBlob(
                    (b) => {
                        // Browsers silently fall back to PNG for unsupported types
                        if (b && b.type === mimeType) resolve(b);
                        else reject(new Error(`${label} output is not supported in this browser`));
                    },
                    mimeType,
                    quality,
                );
            });
        const pixels = () => ctx.getImageData(0, 0, canvas.width, canvas.height);

        switch (targetFormat) {
            case 'jpeg':
                return { blob: await encode('image/jpeg', 'JPG'), extension: 'jpg' };
            case 'png':
                return { blob: await encode('image/png', 'PNG'), extension: 'png' };
            case 'webp':
                return { blob: await encode('image/webp', 'WebP'), extension: 'webp' };
            case 'avif':
            case 'jxl':
                return { blob: await encodeWithCodec(targetFormat, pixels(), quality), extension: targetFormat };
            case 'bmp':
                return { blob: await convertToBmp(pixels()), extension: 'bmp' };
            case 'ico':
                return { blob: await convertToIco(canvas), extension: 'ico' };
            case 'gif':
                return { blob: await convertToGif(canvas, quality), extension: 'gif' };
            case 'tiff':
                return { blob: await convertToTiff(pixels()), extension: 'tiff' };
            case 'svg': {
                // Map quality (0.1 - 1.0) to color count (8 - 128)
                const tracingOptions: Record<string, unknown> = {
                    // Tracing - smooth curves
                    ltres: 1,
                    qtres: 1,
                    pathomit: 0, // Do NOT remove any paths | prevents white spots/gaps in solid areas
                    rightangleenhance: true,

                    // Color quantization
                    numberofcolors: Math.max(8, Math.ceil(quality * 128)),
                    colorsampling: 2, // Deterministic sampling
                    mincolorratio: 0,
                    colorquantcycles: 6, // More cycles = better color convergence, fewer stray colors

                    // SVG rendering
                    scale: 1 / traceShrink,
                    roundcoords: 2,
                    viewbox: true,
                    desc: false,
                    lcpr: 0,
                    qcpr: 0,

                    // Blur preprocessing | slight blur helps merge anti-aliased edge pixels
                    blurradius: 1,
                    blurdelta: 20,
                };
                return { blob: await convertToSvg(pixels(), tracingOptions), extension: 'svg' };
            }
        }
    };

    const processConversion = async () => {
        if (images.length === 0) return;
        setIsProcessing(true);

        try {
            const { targetFormat } = options;
            if (targetFormat === 'avif' || targetFormat === 'jxl') await assertDownloaded(targetFormat);

            if (images.length === 1) {
                const { blob, extension } = await convertImage(images[0]);
                setGain(`${formatBytes(images[0].size)} became ${formatBytes(blob.size)}`);
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `${images[0].name.replace(/\.[^/.]+$/, '')}.${extension}`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            } else {
                // Batch conversion
                const converted: BatchEntry[] = [];
                const usedNames = new Set<string>();
                const failed: string[] = [];

                // Sequential keeps memory bounded and preserves the chosen order for name de-duplication
                for (const image of images) {
                    try {
                        const { blob, extension } = await convertImage(image);
                        const base = image.name.replace(/\.[^/.]+$/, '');
                        let fileName = `${base}.${extension}`;
                        for (let n = 1; usedNames.has(fileName); n++) fileName = `${base}-${n}.${extension}`;
                        usedNames.add(fileName);
                        converted.push({ name: fileName, blob });
                    } catch (e) {
                        console.error(`Failed to convert ${image.name}`, e);
                        failed.push(image.name);
                    }
                }

                if (failed.length === images.length) throw new Error('All conversions failed');
                if (failed.length > 0) toast.error(`Skipped ${failed.length} file(s): ${failed.join(', ')}`);

                setOutputs(converted);
                const total = (sizes: number[]) => sizes.reduce((sum, size) => sum + size, 0);
                const sources = images.filter((image) => !failed.includes(image.name));
                setGain(
                    `${formatBytes(total(sources.map((i) => i.size)))} became ${formatBytes(total(converted.map((f) => f.blob.size)))}`,
                );
            }
        } catch (err) {
            console.error('Conversion failed:', err);
            toast.error(
                err instanceof MissingDownloadError || (err instanceof Error && err.message.includes('not supported'))
                    ? err.message
                    : 'Failed to convert images. Please check if all files are valid.',
            );
        } finally {
            setIsProcessing(false);
        }
    };

    const codecIds = [...new Set(unopened.flatMap((file) => codecFormat(file.name) ?? []))];
    const codecNotice = unopened.length > 0 && (
        <div className="panel space-y-2 p-4">
            <p className="text-gray-700">
                Your browser cannot open {unopened.map((file) => file.name).join(', ')} by itself. Download the codec
                and it opens here.
            </p>
            <DownloadRows ids={codecIds} />
        </div>
    );

    if (images.length === 0) {
        return (
            <div className="space-y-4">
                {codecNotice}
                <StartSheet
                    dropzone={dropzone}
                    title={pair ? `Drop ${pair.from} images here` : 'Drop images here'}
                    hint="JPG, PNG, WebP, GIF, BMP, ICO, SVG, HEIC, AVIF, JPEG XL or TIFF"
                    action="Choose images"
                    onFiles={(files) => void onDrop(files, [])}
                    // The sample is a JPG, so it is only offered where converting it changes something.
                    sample={!pair || pair.from === 'JPG' ? { label: 'Try a NASA photo', files: ['photo'] } : undefined}
                    scene={<ImageConverterScene pair={pair} />}
                />
            </div>
        );
    }

    return (
        <div
            {...getRootProps({ tabIndex: -1 })}
            className="grid w-full items-start gap-x-10 gap-y-8 min-[60rem]:grid-cols-[minmax(0,1fr)_19rem]"
        >
            <div className="min-w-0 space-y-4">
                <p className="text-2xl font-semibold text-pretty text-ink" aria-live="polite">
                    {gain ?? `${images.length} ${images.length === 1 ? 'image' : 'images'} to convert`}
                </p>

                {codecNotice}

                <OutputFiles files={outputs} zipName="converted_images.zip" onClose={() => setOutputs([])} />

                <ImageGrid images={images} onReorder={setImages} onRemove={removeImage} />

                {images.length > 1 && (
                    <p className="text-[0.9375rem] text-gray-600">
                        Drag pictures to reorder them, or drop more files anywhere here
                    </p>
                )}

                {/* The sheet takes drops too, so this one must not pass them on and add them twice */}
                <div onDrop={(event) => event.stopPropagation()}>
                    <AddFiles
                        dropzone={dropzone}
                        label="Add more images"
                        drive={{ onFiles: (files) => void onDrop(files, []) }}
                    />
                </div>
            </div>

            <ImageSettings
                options={options}
                onOptionsChange={(next) => {
                    setGain(null);
                    setOptions(next);
                }}
                onConvert={processConversion}
                isProcessing={isProcessing}
                hasImages={images.length > 0}
            />
        </div>
    );
}
