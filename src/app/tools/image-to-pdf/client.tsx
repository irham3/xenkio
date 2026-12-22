'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useDropzone, FileRejection } from '@/lib/file-drop';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ConversionOptions, ImageFile } from '@/features/image-to-pdf/types';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ImageToPdfScene } from '@/features/image-to-pdf/components/image-to-pdf-scene';
import { ImageGrid } from '@/features/image-to-pdf/components/image-grid';
import { ImageSettings } from '@/features/image-to-pdf/components/image-settings';
import { createPdfFromImages } from '@/features/image-to-pdf/lib/convert';
import { downloadBlob, pdfBlob } from '@/features/merge-pdf/lib/pdf-utils';
import { OutputFiles } from '@/components/tools/output-files';
import type { BatchEntry } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';

const DEFAULT_OPTIONS: ConversionOptions = {
    pageMode: 'original',
    standardSize: 'A4',
    orientation: 'auto',
    margin: 'none',
    outputMode: 'single',
};

const ACCEPT = {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/webp': ['.webp'],
    'image/gif': ['.gif'],
    'image/bmp': ['.bmp'],
};

/** Creates a preview entry, rejecting files the browser cannot decode. */
async function loadImage(file: File): Promise<ImageFile> {
    const preview = URL.createObjectURL(file);
    const probe = new window.Image();
    probe.src = preview;
    try {
        await probe.decode();
    } catch (error) {
        URL.revokeObjectURL(preview);
        throw error;
    }
    return { id: crypto.randomUUID(), file, name: file.name, size: file.size, preview, rotation: 0 };
}

const revokePreviews = (images: ImageFile[]) => images.forEach((image) => URL.revokeObjectURL(image.preview));

/** Downloads a single PDF at once; with one PDF per image it returns them to be listed. */
async function convertImages(images: ImageFile[], options: ConversionOptions): Promise<BatchEntry[]> {
    const pdfName = (image: ImageFile) => image.name.replace(/\.[^/.]+$/, '');

    if (options.outputMode === 'single' || images.length === 1) {
        const filename = options.outputMode === 'single' ? 'images' : pdfName(images[0]);
        downloadBlob(pdfBlob(await createPdfFromImages(images, options)), `${filename}.pdf`);
        return [];
    }

    const outputs: BatchEntry[] = [];
    const used = new Set<string>();
    for (const image of images) {
        // photo.jpg and photo.png must not overwrite each other in the archive.
        let name = pdfName(image);
        for (let copy = 2; used.has(name.toLowerCase()); copy++) name = `${pdfName(image)}-${copy}`;
        used.add(name.toLowerCase());
        outputs.push({ name: `${name}.pdf`, blob: pdfBlob(await createPdfFromImages([image], options)) });
    }
    return outputs;
}

export function ImageToPdfClient() {
    const [images, setImages] = useState<ImageFile[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [outputs, setOutputs] = useState<BatchEntry[]>([]);
    useLeaveGuard(isProcessing);
    const [pendingLoads, setPendingLoads] = useState(0);
    const [options, setOptions] = useState<ConversionOptions>(DEFAULT_OPTIONS);
    // Bumped on unmount so images still decoding are discarded.
    const listVersion = useRef(0);
    const imagesRef = useRef(images);

    useEffect(() => {
        imagesRef.current = images;
    }, [images]);

    // Previews are only released on removal or when leaving the page.
    useEffect(
        () => () => {
            listVersion.current += 1;
            revokePreviews(imagesRef.current);
        },
        [],
    );

    const onDrop = useCallback(async (acceptedFiles: File[], rejections: FileRejection[]) => {
        const failures = rejections.map(({ file }) => file.name);
        const version = listVersion.current;
        setPendingLoads((count) => count + 1);

        const loaded: ImageFile[] = [];
        for (const file of acceptedFiles) {
            try {
                loaded.push(await loadImage(file));
            } catch (error) {
                console.warn(`Failed to load image: ${file.name}`, error);
                failures.push(file.name);
            }
        }

        setPendingLoads((count) => count - 1);
        if (version !== listVersion.current) {
            revokePreviews(loaded);
            return;
        }
        if (failures.length > 0) toast.error(`Not a supported image: ${failures.join(', ')}`);
        if (loaded.length > 0) setImages((prev) => [...prev, ...loaded]);
    }, []);

    const dropzone = useDropzone({
        onDrop,
        accept: ACCEPT,
        noClick: images.length > 0, // Disable click on container when images exist (to allow button click)
        noKeyboard: true,
    });
    const { getRootProps, getInputProps, isDragActive } = dropzone;
    const adder = useDropzone({ onDrop, accept: ACCEPT });

    const removeImage = (id: string) => {
        revokePreviews(images.filter((image) => image.id === id));
        setImages((prev) => prev.filter((image) => image.id !== id));
    };

    const rotateImage = (id: string) =>
        setImages((prev) =>
            prev.map((image) => (image.id === id ? { ...image, rotation: image.rotation + 90 } : image)),
        );

    const convertToPdf = async () => {
        if (images.length === 0) return;
        setIsProcessing(true);

        try {
            setOutputs(await convertImages(images, options));
        } catch (error) {
            console.error('Conversion failed:', error);
            toast.error(error instanceof Error ? error.message : 'Failed to convert images to PDF.');
        } finally {
            setIsProcessing(false);
        }
    };

    if (images.length === 0) {
        return (
            <StartSheet
                dropzone={dropzone}
                title="Drop images here"
                hint="JPG, PNG, WebP, GIF or BMP, one page each"
                action="Choose images"
                onFiles={(files) => void onDrop(files, [])}
                sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                scene={<ImageToPdfScene />}
            />
        );
    }

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_20rem]">
            {/* The pictures, also the drop target for more */}
            <div
                {...getRootProps({
                    className: cn('min-w-0 space-y-5', isDragActive && 'ring-2 ring-primary ring-offset-4'),
                })}
            >
                <input {...getInputProps()} />
                <OutputFiles files={outputs} zipName="converted_images.zip" onClose={() => setOutputs([])} />
                <ImageGrid images={images} onReorder={setImages} onRotate={rotateImage} onRemove={removeImage} />
                <p role="status" className="text-gray-600">
                    {pendingLoads > 0 ? 'Reading images' : 'Drag to reorder, or drop more images here'}
                </p>
                <AddFiles dropzone={adder} label="Add images" drive={{ onFiles: (files) => void onDrop(files, []) }} />
            </div>

            <ImageSettings
                images={images}
                options={options}
                onOptionsChange={setOptions}
                onConvert={convertToPdf}
                isProcessing={isProcessing}
                isLoading={pendingLoads > 0}
            />
        </div>
    );
}
