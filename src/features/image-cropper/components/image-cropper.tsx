'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import ReactCrop, { centerCrop, makeAspectCrop, convertToPixelCrop, Crop, PixelCrop } from 'react-image-crop';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import {
    ArrowClockwise,
    DownloadSimple,
    UploadSimple,
    Trash,
    Crop as CropIcon,
    MagnifyingGlassPlus,
    Monitor,
    DeviceMobile,
    Square,
    Sliders,
    Plus,
} from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { canvasPreview, downloadCrop, rotateQuarter } from '../lib/crop-utils';

const OUTPUT_EXT: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
};
import { DriveLinkImport } from '@/components/shared';
import { cn } from '@/lib/utils';
import 'react-image-crop/dist/ReactCrop.css';

// Helper to center the crop initially
function centerAspectCrop(mediaWidth: number, mediaHeight: number, aspect: number) {
    return centerCrop(
        makeAspectCrop(
            {
                unit: '%',
                width: 90,
            },
            aspect,
            mediaWidth,
            mediaHeight,
        ),
        mediaWidth,
        mediaHeight,
    );
}

const ASPECTS = [
    { value: 0, label: 'Free / custom', icon: CropIcon },
    { value: 1, label: 'Square (1:1)', icon: Square },
    { value: 4 / 5, label: 'Instagram portrait (4:5)', icon: DeviceMobile },
    { value: 1.91 / 1, label: 'Instagram landscape (1.91:1)', icon: Monitor },
    { value: 16 / 9, label: 'Landscape (16:9)', icon: Monitor },
    { value: 4 / 3, label: 'Standard (4:3)', icon: Monitor },
    { value: 9 / 16, label: 'Portrait (9:16)', icon: DeviceMobile },
    { value: 3 / 4, label: 'Portrait (3:4)', icon: DeviceMobile },
    { value: 2 / 1, label: 'Twitter header (2:1)', icon: Monitor },
];

export default function ImageCropper() {
    const [imgSrc, setImgSrc] = useState('');
    const previewCanvasRef = useRef<HTMLCanvasElement>(null);
    const imgRef = useRef<HTMLImageElement>(null);
    const [crop, setCrop] = useState<Crop>();
    const [completedCrop, setCompletedCrop] = useState<PixelCrop>();

    // Controls
    const [scale, setScale] = useState(1);
    const [rotate, setRotate] = useState(0);
    const [aspect, setAspect] = useState<number | undefined>(undefined);
    const [fileName, setFileName] = useState('cropped-image');
    const [mimeType, setMimeType] = useState('image/png');
    // natural / displayed size, to report the real output dimensions
    const [pixelScale, setPixelScale] = useState({ x: 1, y: 1 });
    const [isRotating, setIsRotating] = useState(false);

    // Revoke the object URL when it is replaced or on unmount
    useEffect(() => {
        if (!imgSrc) return;
        return () => URL.revokeObjectURL(imgSrc);
    }, [imgSrc]);

    const onSelectFile = (file: File) => {
        setFileName(file.name.replace(/\.[^/.]+$/, ''));
        setMimeType(OUTPUT_EXT[file.type] ? file.type : 'image/png');
        setCrop(undefined);
        setCompletedCrop(undefined);
        setScale(1);
        setRotate(0);
        setImgSrc(URL.createObjectURL(file));
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (acceptedFiles: File[], rejected: FileRejection[]) => {
            if (acceptedFiles[0]) {
                onSelectFile(acceptedFiles[0]);
            } else if (rejected.length > 0) {
                toast.error('Please choose a PNG, JPG or WebP image');
            }
        },
        accept: {
            'image/png': ['.png'],
            'image/jpeg': ['.jpg', '.jpeg'],
            'image/webp': ['.webp'],
        },
        multiple: false,
    });

    // Apply a crop and mark it complete so the preview and download work without a drag
    const applyCrop = (next: Crop, width: number, height: number) => {
        setCrop(next);
        setCompletedCrop(convertToPixelCrop(next, width, height));
    };

    function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
        const { width, height, naturalWidth, naturalHeight } = e.currentTarget;
        setPixelScale({ x: naturalWidth / width, y: naturalHeight / height });
        applyCrop(
            aspect ? centerAspectCrop(width, height, aspect) : { unit: '%', x: 5, y: 5, width: 90, height: 90 },
            width,
            height,
        );
    }

    // Effect for updating preview canvas
    useEffect(() => {
        if (completedCrop?.width && completedCrop?.height && imgRef.current && previewCanvasRef.current) {
            // We use the canvasPreview function from utils
            canvasPreview(imgRef.current, previewCanvasRef.current, completedCrop, scale, rotate);
        }
    }, [completedCrop, scale, rotate]);

    const handleDownload = async () => {
        if (!imgRef.current || !completedCrop) {
            toast.error('Crop not ready');
            return;
        }

        try {
            await downloadCrop(
                imgRef.current,
                completedCrop,
                `${fileName}-cropped.${OUTPUT_EXT[mimeType]}`,
                mimeType,
                scale,
                rotate,
            );
            toast.success('Image downloaded');
        } catch (e) {
            console.error(e);
            toast.error('Error downloading crop');
        }
    };

    const handleQuarterTurn = async (direction: 1 | -1) => {
        const image = imgRef.current;
        if (!image) return;

        setIsRotating(true);
        try {
            const blob = await rotateQuarter(image, direction);
            // The editor may have been reset while the canvas was encoding.
            if (imgRef.current !== image) return;
            setCrop(undefined);
            setCompletedCrop(undefined);
            setImgSrc(URL.createObjectURL(blob));
        } catch (e) {
            console.error(e);
            toast.error('Could not rotate this image');
        } finally {
            setIsRotating(false);
        }
    };

    const handleAspectChange = (value: string) => {
        const val = Number(value);
        if (val === 0) {
            setAspect(undefined);
        } else {
            setAspect(val);
            if (imgRef.current) {
                const { width, height } = imgRef.current;
                applyCrop(centerAspectCrop(width, height, val), width, height);
            }
        }
    };

    const reset = () => {
        setImgSrc('');
        setCrop(undefined);
        setCompletedCrop(undefined);
        setScale(1);
        setRotate(0);
        setAspect(undefined);
    };

    if (!imgSrc) {
        return (
            <div className="w-full max-w-3xl mx-auto">
                <div
                    {...getRootProps()}
                    className={cn(
                        'dropzone cursor-pointer p-8 sm:p-16',
                        isDragActive && 'border-primary bg-primary-50',
                    )}
                >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center justify-center gap-4 text-center">
                        <UploadSimple className="h-8 w-8 text-brand" weight="duotone" />
                        <div className="space-y-2">
                            <p className="text-xl font-semibold text-ink">
                                {isDragActive ? 'Drop your image here' : 'Select an image to crop'}
                            </p>
                            <p className="text-gray-600">PNG, JPG or WebP</p>
                        </div>
                        <Button size="lg" className="pointer-events-none">
                            <Plus className="w-4 h-4 mr-2" weight="duotone" />
                            Select image
                        </Button>
                    </div>
                </div>
                <DriveLinkImport onFile={onSelectFile} />
            </div>
        );
    }

    return (
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-4">
            {/* Editor Area */}
            <div className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:col-span-3 lg:self-start">
                <div className="relative min-h-80 lg:min-h-125 theme-fixed bg-ink rounded-2xl flex items-center justify-center overflow-hidden">
                    <div className="relative w-full h-full p-4 sm:p-8 flex items-center justify-center">
                        <ReactCrop
                            crop={crop}
                            onChange={(_, percentCrop) => setCrop(percentCrop)}
                            onComplete={(c) => setCompletedCrop(c)}
                            aspect={aspect}
                            className="max-h-[600px]"
                        >
                            {/* width/height are required by next/image; w-auto h-auto keeps the natural size */}
                            <Image
                                ref={imgRef}
                                alt={`${fileName} (crop area)`}
                                src={imgSrc}
                                width={0}
                                height={0}
                                unoptimized
                                loading="eager"
                                style={{ transform: `scale(${scale}) rotate(${rotate}deg)` }}
                                onLoad={onImageLoad}
                                className="w-auto h-auto max-w-full max-h-[600px] object-contain shadow-medium rounded-sm"
                            />
                        </ReactCrop>
                    </div>
                </div>
            </div>

            {/* Sidebar Controls */}
            <div className="panel p-5 space-y-5 h-fit lg:col-span-1 lg:sticky lg:top-24">
                <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
                    <Sliders className="w-5 h-5 text-primary-600" weight="duotone" />
                    <h2 className="font-semibold text-ink">Settings</h2>

                    {imgSrc && (
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={reset}
                            className="ml-auto h-11 w-11 text-gray-600 hover:text-error-600 hover:bg-error-50 cursor-pointer"
                            title="Reset all"
                            aria-label="Remove image and reset"
                        >
                            <Trash className="w-3.5 h-3.5" weight="duotone" />
                        </Button>
                    )}
                </div>

                {/* PREVIEW CARD */}
                {!!completedCrop && (
                    <div className="space-y-2">
                        <Label className="text-xs font-semibold text-gray-600">Preview</Label>
                        <div className="bg-washi rounded-xl p-4 flex flex-col items-center justify-center space-y-2">
                            <canvas
                                ref={previewCanvasRef}
                                className="border border-gray-200 border-dashed rounded-lg object-contain max-h-[150px] max-w-full bg-[url('/transparent-grid.svg')]"
                                style={{
                                    width: completedCrop?.width ? Math.round(completedCrop.width) : 'auto',
                                    height: completedCrop?.height ? Math.round(completedCrop.height) : 'auto',
                                }}
                                aria-label="Crop preview"
                            />
                            <p className="text-xs text-gray-600 font-mono">
                                {completedCrop
                                    ? `${Math.floor(completedCrop.width * pixelScale.x)} x ${Math.floor(completedCrop.height * pixelScale.y)} px`
                                    : ''}
                            </p>
                        </div>
                    </div>
                )}

                <div className="space-y-4">
                    {/* Aspect Ratio */}
                    <div className="space-y-2">
                        <Label htmlFor="crop-aspect" className="text-xs font-semibold text-gray-600">
                            Aspect ratio
                        </Label>
                        <Select value={aspect?.toString() || '0'} onValueChange={handleAspectChange}>
                            <SelectTrigger id="crop-aspect" className="w-full cursor-pointer">
                                <SelectValue placeholder="Select ratio" />
                            </SelectTrigger>
                            <SelectContent>
                                {ASPECTS.map((a) => (
                                    <SelectItem key={a.value} value={a.value.toString()} className="cursor-pointer">
                                        <div className="flex items-center gap-2">
                                            <a.icon className="w-4 h-4 opacity-50" />
                                            {a.label}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Zoom / Scale */}
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <Label className="text-xs font-semibold text-gray-600">Zoom</Label>
                            <span className="text-xs text-gray-700 font-mono bg-washi-deep px-1.5 py-0.5 rounded">
                                {scale.toFixed(1)}x
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            <MagnifyingGlassPlus className="w-4 h-4 text-gray-500" weight="duotone" />
                            <Slider
                                value={[scale]}
                                min={0.1}
                                max={3}
                                step={0.1}
                                onValueChange={(vals) => setScale(vals[0])}
                                className="cursor-pointer"
                            />
                        </div>
                    </div>

                    {/* Rotate */}
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <Label className="text-xs font-semibold text-gray-600">Straighten</Label>
                            <span className="text-xs text-gray-700 font-mono bg-washi-deep px-1.5 py-0.5 rounded">
                                {rotate}°
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            <ArrowClockwise className="w-4 h-4 text-gray-500" weight="duotone" />
                            <Slider
                                value={[rotate]}
                                min={-45}
                                max={45}
                                step={1}
                                onValueChange={(vals) => setRotate(vals[0])}
                                className="cursor-pointer"
                            />
                        </div>
                        <div className="flex gap-2 justify-between pt-1">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleQuarterTurn(-1)}
                                disabled={isRotating}
                                className="flex-1 font-mono cursor-pointer"
                            >
                                -90°
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setRotate(0)}
                                className="flex-1 font-mono cursor-pointer"
                            >
                                0°
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleQuarterTurn(1)}
                                disabled={isRotating}
                                className="flex-1 font-mono cursor-pointer"
                            >
                                +90°
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Download */}
                <div className="pt-4 border-t border-gray-200">
                    <Button
                        onClick={handleDownload}
                        size="lg"
                        disabled={!completedCrop || !imgSrc}
                        className="w-full cursor-pointer"
                    >
                        <DownloadSimple className="w-5 h-5 mr-2" weight="duotone" />
                        Download crop
                    </Button>
                </div>
            </div>
        </div>
    );
}
