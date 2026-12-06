'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadSimple, DownloadSimple, Eye, ArrowCounterClockwise, Info } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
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
    const [image, setImage] = useState<{ fileName: string } | null>(null);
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
            setImage({ fileName: file.name });
            if (scale < 1) {
                toast.info(`Large image resized to ${canvas.width} x ${canvas.height}`);
            } else {
                toast.success('Image loaded');
            }
        } catch {
            toast.error('Failed to read image file');
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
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

    const handleReset = useCallback((): void => {
        // Zero-sized canvases release their pixel memory.
        for (const canvas of [sourceCanvasRef.current, simulatedCanvasRef.current]) {
            if (canvas) canvas.width = canvas.height = 0;
        }
        setImage(null);
    }, []);

    const currentSimulation = SIMULATION_TYPES.find((t) => t.id === selectedType);

    return (
        <div className="w-full max-w-5xl mx-auto space-y-6">
            {/* Upload Area */}
            {!image && (
                <>
                    <div
                        {...getRootProps()}
                        className={cn(
                            'dropzone relative p-8 lg:p-16 cursor-pointer group',
                            isDragActive && 'border-primary bg-primary-50',
                        )}
                    >
                        <input {...getInputProps()} />
                        <div className="flex flex-col items-center justify-center text-center space-y-6">
                            <UploadSimple className="w-10 h-10 text-brand" weight="duotone" />
                            <div className="space-y-2">
                                <h3 className="text-xl font-semibold text-ink">
                                    {isDragActive ? 'Drop your image here' : 'Upload an image'}
                                </h3>
                                <p className="text-sm text-gray-600 max-w-xs mx-auto">
                                    JPG, PNG or WebP, or paste from the clipboard
                                </p>
                            </div>
                            <Button
                                size="lg"
                                className="mt-4 rounded-xl px-8 bg-solid hover:bg-solid-hover transition-colors cursor-pointer"
                                type="button"
                            >
                                <Eye className="w-4 h-4 mr-2" weight="duotone" />
                                Choose image
                            </Button>
                        </div>
                    </div>
                    <DriveLinkImport onFile={(file) => void processImage(file)} />
                </>
            )}

            {/* Simulation Controls & Results */}
            {image && (
                <>
                    {/* Type Selector */}
                    <div className="panel p-5 lg:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                            <h3 className="text-sm font-semibold text-ink">Color blindness type</h3>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    onClick={handleDownload}
                                    className="rounded-lg text-xs cursor-pointer"
                                >
                                    <DownloadSimple className="w-3.5 h-3.5 mr-1.5" weight="duotone" />
                                    Download
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={handleReset}
                                    className="rounded-lg text-xs cursor-pointer"
                                >
                                    <ArrowCounterClockwise className="w-3.5 h-3.5 mr-1.5" weight="duotone" />
                                    New image
                                </Button>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {SIMULATION_TYPES.map((type) => (
                                <button
                                    key={type.id}
                                    onClick={() => setSelectedType(type.id)}
                                    aria-pressed={selectedType === type.id}
                                    className={cn(
                                        'min-h-11 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors text-left cursor-pointer',
                                        selectedType === type.id
                                            ? 'bg-solid text-white'
                                            : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200',
                                    )}
                                >
                                    <span className="block font-semibold">{type.label}</span>
                                    <span
                                        className={cn(
                                            'block mt-0.5',
                                            selectedType === type.id ? 'text-primary-100' : 'text-gray-600',
                                        )}
                                    >
                                        {type.prevalence}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Info Banner */}
                    {currentSimulation && (
                        <div className="flex items-start gap-3 bg-primary-50 border border-primary-100 rounded-xl px-4 py-3">
                            <Info className="w-4 h-4 text-brand mt-0.5 shrink-0" weight="duotone" />
                            <div>
                                <p className="text-sm font-semibold text-primary-900">{currentSimulation.label}</p>
                                <p className="text-xs text-primary-800 mt-0.5">
                                    {currentSimulation.description} Prevalence: {currentSimulation.prevalence}.
                                </p>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Image Comparison (always mounted: the upload draws straight into it) */}
            <div className={cn('grid md:grid-cols-2 gap-4', !image && 'hidden')}>
                <div className="panel overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100">
                        <h4 className="text-sm font-semibold text-ink">Original</h4>
                    </div>
                    <div className="p-3 flex items-center justify-center bg-gray-50 min-h-50">
                        <canvas
                            ref={sourceCanvasRef}
                            role="img"
                            aria-label="Original image"
                            className="max-w-full max-h-125 rounded-lg object-contain"
                        />
                    </div>
                </div>

                <div className="panel overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100">
                        <h4 className="text-sm font-semibold text-ink">Simulated: {currentSimulation?.label}</h4>
                    </div>
                    <div className="p-3 flex items-center justify-center bg-gray-50 min-h-50">
                        <canvas
                            ref={simulatedCanvasRef}
                            role="img"
                            aria-label={`${currentSimulation?.label} simulation`}
                            className="max-w-full max-h-125 rounded-lg object-contain"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
