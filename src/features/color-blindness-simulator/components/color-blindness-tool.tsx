'use client';

import { Choices } from '@/components/tools/spread';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ColorBlindnessScene } from './color-blindness-scene';
import { useState, useRef, useCallback, useEffect } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { CompareView } from '@/components/tools/compare-view';
import { simulatePixels, type ColorBlindnessType } from '../lib/simulate';

interface SimulationType {
    id: ColorBlindnessType;
    label: string;
    description: string;
    prevalence: string;
}

const SIMULATION_TYPES: SimulationType[] = [
    {
        id: 'protanopia',
        label: 'Protanopia',
        description: 'Complete inability to perceive red light. Red appears dark.',
        prevalence: '~1% of men',
    },
    {
        id: 'deuteranopia',
        label: 'Deuteranopia',
        description: 'Complete inability to perceive green light. Green and red appear similar.',
        prevalence: '~1% of men',
    },
    {
        id: 'tritanopia',
        label: 'Tritanopia',
        description: 'Complete inability to perceive blue light. Blue appears green.',
        prevalence: '~0.003%',
    },
    {
        id: 'protanomaly',
        label: 'Protanomaly',
        description: 'Reduced sensitivity to red light. Red appears weaker.',
        prevalence: '~1% of men',
    },
    {
        id: 'deuteranomaly',
        label: 'Deuteranomaly',
        description: 'Reduced sensitivity to green light. The most common type.',
        prevalence: '~5% of men',
    },
    {
        id: 'tritanomaly',
        label: 'Tritanomaly',
        description: 'Reduced sensitivity to blue light. Blue appears weaker.',
        prevalence: '~0.01%',
    },
    {
        id: 'achromatopsia',
        label: 'Achromatopsia',
        description: 'Total color blindness. Only shades of gray are perceived.',
        prevalence: 'Very rare',
    },
    {
        id: 'achromatomaly',
        label: 'Achromatomaly',
        description: 'Partial color blindness. Colors appear muted and desaturated.',
        prevalence: 'Very rare',
    },
];

const ACCEPTED_FORMATS: Record<string, string[]> = {
    'image/jpeg': [],
    'image/png': [],
    'image/webp': [],
};

// Mobile Safari refuses canvases larger than this.
const MAX_PIXELS = 16_777_216;

export function ColorBlindnessTool() {
    const [image, setImage] = useState<{ fileName: string; width: number; height: number } | null>(null);
    const [selectedType, setSelectedType] = useState<ColorBlindnessType>('deuteranopia');

    const sourceCanvasRef = useRef<HTMLCanvasElement>(null);
    const simulatedCanvasRef = useRef<HTMLCanvasElement>(null);

    const processImage = useCallback(async (file: File): Promise<void> => {
        const canvas = sourceCanvasRef.current;
        if (!canvas) return;

        try {
            // createImageBitmap applies the EXIF orientation.
            const bitmap = await createImageBitmap(file);
            const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (bitmap.width * bitmap.height)));
            canvas.width = Math.floor(bitmap.width * scale);
            canvas.height = Math.floor(bitmap.height * scale);
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) throw new Error('2D canvas unavailable');
            ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            bitmap.close();
            setImage({ fileName: file.name, width: canvas.width, height: canvas.height });
            if (scale < 1) {
                toast.info(`Large image resized to ${canvas.width} x ${canvas.height}`);
            } else {
                toast.success('Image loaded');
            }
        } catch {
            toast.error('Failed to read image file');
        }
    }, []);

    const dropzone = useDropzone({
        onDrop: (acceptedFiles: File[]) => {
            if (acceptedFiles.length > 0) {
                void processImage(acceptedFiles[0]);
            }
        },
        accept: ACCEPTED_FORMATS,
        multiple: false,
        onDropRejected: () => {
            toast.error('Invalid file format. Please upload JPG, PNG, or WebP.');
        },
    });

    useEffect(() => {
        const onPaste = (event: ClipboardEvent) => {
            const file = Array.from(event.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'));
            if (file) void processImage(file);
        };
        window.addEventListener('paste', onPaste);
        return () => window.removeEventListener('paste', onPaste);
    }, [processImage]);

    useEffect(() => {
        const source = sourceCanvasRef.current;
        const target = simulatedCanvasRef.current;
        const sourceCtx = source?.getContext('2d');
        const targetCtx = target?.getContext('2d');
        if (!image || !source || !target || !sourceCtx || !targetCtx) return;

        const pixels = sourceCtx.getImageData(0, 0, source.width, source.height);
        simulatePixels(pixels.data, selectedType);
        target.width = source.width;
        target.height = source.height;
        targetCtx.putImageData(pixels, 0, 0);
    }, [image, selectedType]);

    const handleDownload = useCallback((): void => {
        const canvas = simulatedCanvasRef.current;
        if (!canvas || !image) return;

        canvas.toBlob((blob) => {
            if (!blob) {
                toast.error('Failed to generate image');
                return;
            }
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${image.fileName.replace(/\.[^.]+$/, '')}-${selectedType}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.success('Image downloaded');
        }, 'image/png');
    }, [image, selectedType]);

    const currentSimulation = SIMULATION_TYPES.find((t) => t.id === selectedType);

    return (
        <div className="w-full space-y-6">
            {/* Upload Area */}
            {!image && (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a picture here"
                    hint="JPG, PNG or WebP, or paste it from the clipboard"
                    action="Choose a picture"
                    scene={<ColorBlindnessScene />}
                    onFiles={([file]) => void processImage(file)}
                    sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                />
            )}

            {/* The comparison is always mounted: the upload draws straight into its canvases. */}
            <div
                className={cn(
                    'grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]',
                    !image && 'hidden',
                )}
            >
                <div className="tool-stage min-w-0 space-y-3">
                    <h2 className="text-xl font-semibold text-ink">Original and {currentSimulation?.label}</h2>
                    <CompareView
                        before={<canvas ref={sourceCanvasRef} className="block size-full" />}
                        after={<canvas ref={simulatedCanvasRef} className="block size-full" />}
                        width={image?.width || 1}
                        height={image?.height || 1}
                        zoom="fit"
                        beforeAlt="Original image"
                        afterAlt={`${currentSimulation?.label} simulation`}
                        beforeLabel="Original"
                        afterLabel="Simulated"
                    />
                    <p className="text-gray-600">Drag the divider to compare</p>
                    {image && <AddFiles dropzone={dropzone} label="Choose another picture" />}
                </div>

                <div className="tool-side min-w-0 space-y-5">
                    <Choices
                        showLegend
                        legend="Color blindness type"
                        name="blindness-type"
                        value={selectedType}
                        options={SIMULATION_TYPES.map(({ id, label }) => ({ value: id, label }))}
                        onChange={setSelectedType}
                    />
                    {currentSimulation && (
                        <p className="text-gray-700">
                            {currentSimulation.description} Prevalence: {currentSimulation.prevalence}
                        </p>
                    )}
                    <div className="tool-action">
                        <button type="button" className="btn-primary" onClick={handleDownload}>
                            <DownloadSimple className="size-4" weight="bold" />
                            Download
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
