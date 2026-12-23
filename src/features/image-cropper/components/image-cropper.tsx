'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ImageCropperScene } from './image-cropper-scene';
import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import ReactCrop, { centerCrop, makeAspectCrop, convertToPixelCrop, Crop, PixelCrop } from 'react-image-crop';
import { useDropzone, type FileRejection } from '@/lib/file-drop';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { DownloadSimple, Crop as CropIcon, Monitor, DeviceMobile, Square } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { canvasPreview, downloadCrop, rotateQuarter } from '../lib/crop-utils';

const OUTPUT_EXT: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
};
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

    const dropzone = useDropzone({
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

    if (!imgSrc) {
        return (
            <StartSheet
                dropzone={dropzone}
                title="Drop an image to crop"
                hint="PNG, JPG or WebP. Rotate and straighten it too"
                action="Choose an image"
                scene={<ImageCropperScene />}
                onFiles={([file]) => onSelectFile(file)}
                sample={{ label: 'Try a NASA photo', files: ['photo'] }}
            />
        );
    }

    return (
        <div className="grid w-full items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
            {/* Editor Area */}
            <div className="tool-stage min-w-0 space-y-4 min-[54rem]:sticky min-[54rem]:top-24 min-[54rem]:self-start">
                <div className="relative min-h-80 min-[54rem]:min-h-125 theme-fixed bg-ink rounded-2xl flex items-center justify-center overflow-hidden">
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
                <AddFiles dropzone={dropzone} label="Choose another image" />
            </div>

            {/* Sidebar Controls */}
            <div className="tool-side min-w-0 space-y-6">
                <h2 className="text-xl font-semibold text-ink">Settings</h2>

                {/* PREVIEW CARD */}
                {!!completedCrop && (
                    <div className="space-y-2">
                        <p className="font-medium text-ink">Preview</p>
                        <canvas
                            ref={previewCanvasRef}
                            className="max-h-[150px] max-w-full object-contain shadow-soft bg-[url('/transparent-grid.svg')]"
                            style={{
                                width: completedCrop?.width ? Math.round(completedCrop.width) : 'auto',
                                height: completedCrop?.height ? Math.round(completedCrop.height) : 'auto',
                            }}
                            aria-label="Crop preview"
                        />
                        <p className="text-gray-600 tabular-nums">
                            {`${Math.floor(completedCrop.width * pixelScale.x)} × ${Math.floor(completedCrop.height * pixelScale.y)} px`}
                        </p>
                    </div>
                )}

                <div className="space-y-6">
                    {/* Aspect Ratio */}
                    <div className="space-y-2">
                        <Label htmlFor="crop-aspect" className="text-base text-ink">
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
                                            <a.icon weight="bold" className="w-4 h-4 opacity-50" />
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
                            <p className="font-medium text-ink">Zoom</p>
                            <span className="text-ink tabular-nums">{scale.toFixed(1)}x</span>
                        </div>
                        <div className="flex items-center gap-3">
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
                            <p className="font-medium text-ink">Straighten</p>
                            <span className="text-ink tabular-nums">{rotate}°</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <Slider
                                value={[rotate]}
                                min={-45}
                                max={45}
                                step={1}
                                onValueChange={(vals) => setRotate(vals[0])}
                                className="cursor-pointer"
                            />
                        </div>
                        <div className="flex flex-wrap gap-x-5">
                            <button
                                type="button"
                                onClick={() => handleQuarterTurn(-1)}
                                disabled={isRotating}
                                className="link-action"
                            >
                                Turn -90°
                            </button>
                            <button type="button" onClick={() => setRotate(0)} className="link-action">
                                0°
                            </button>
                            <button
                                type="button"
                                onClick={() => handleQuarterTurn(1)}
                                disabled={isRotating}
                                className="link-action"
                            >
                                Turn +90°
                            </button>
                        </div>
                    </div>
                </div>

                {/* Download */}
                <div className="tool-action">
                    <button
                        type="button"
                        onClick={handleDownload}
                        disabled={!completedCrop || !imgSrc}
                        className="btn-primary"
                    >
                        <DownloadSimple className="size-4" weight="bold" />
                        Download crop
                    </button>
                </div>
            </div>
        </div>
    );
}
