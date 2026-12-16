'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useDropzone, type FileRejection } from '@/lib/file-drop';
import { Plus, Trash } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ConversionOptions, ImageFile, ImageFormat } from '@/features/image-converter/types';
import { StepHeading } from '@/components/tools/step-heading';
import { ImageUploader } from '@/features/image-converter/components/image-uploader';
import { ImageGrid } from '@/features/image-converter/components/image-grid';
import { ImageSettings } from '@/features/image-converter/components/image-settings';
import { OutputFiles } from '@/components/tools/output-files';
import type { BatchEntry } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
import { DownloadRows } from '@/components/tools/download-rows';
import { assertDownloaded, downloads, MissingDownloadError } from '@/lib/downloads';
import { codecFormat, decodeToPng, encodeWithCodec } from '@/features/image-converter/utils/wasm-codec';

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

export function ImageConverterClient({ initialFormat = 'jpeg' }: { initialFormat?: ImageFormat }) {
    const [images, setImages] = useState<ImageFile[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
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

    const {
        getRootProps,
        getInputProps,
        isDragActive,
        open: openFileDialog,
    } = useDropzone({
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

    const removeImage = (id: string) => {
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

    const handleReset = () => {
        images.forEach((img) => {
            if (img.preview) URL.revokeObjectURL(img.preview);
            if (img.convertedUrl) URL.revokeObjectURL(img.convertedUrl);
        });
        setImages([]);
        setOutputs([]);
        unopenedRef.current = [];
        setUnopened([]);
        setOptions({
            targetFormat: initialFormat,
            quality: 0.9,
            maintainAspectRatio: true,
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
            <p className="text-sm text-gray-600">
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
                <ImageUploader
                    isDragActive={isDragActive}
                    getRootProps={getRootProps}
                    getInputProps={getInputProps}
                    description="JPG, PNG, WebP, GIF, BMP, ICO, SVG, HEIC, AVIF, JPEG XL or TIFF"
                    onDriveFile={(file) => void onDrop([file], [])}
                />
            </div>
        );
    }

    return (
        <div {...getRootProps({ tabIndex: -1 })} className="grid w-full grid-cols-1 gap-6 lg:grid-cols-4">
            {/* Left: Preview Grid */}
            <div className="space-y-4 lg:col-span-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <StepHeading step={1}>Preview & reorder</StepHeading>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={openFileDialog} className="cursor-pointer">
                            <Plus className="w-4 h-4 mr-2" weight="bold" />
                            Add images
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleReset}
                            className="text-error-600 hover:text-error-600 hover:bg-error-50 cursor-pointer"
                        >
                            <Trash className="w-4 h-4 mr-2" weight="bold" />
                            Clear all
                        </Button>
                    </div>
                </div>

                {codecNotice}

                <OutputFiles files={outputs} zipName="converted_images.zip" onClose={() => setOutputs([])} />

                <ImageGrid images={images} onReorder={setImages} onRemove={removeImage} />

                <p className="text-sm text-center text-gray-500 mt-2">
                    Drag thumbnails to reorder, or drop more files anywhere here
                </p>

                <input {...getInputProps()} className="hidden" />
            </div>

            {/* Right: Gear Panel */}
            <ImageSettings
                options={options}
                onOptionsChange={setOptions}
                onReset={handleReset}
                onConvert={processConversion}
                isProcessing={isProcessing}
                hasImages={images.length > 0}
            />
        </div>
    );
}
