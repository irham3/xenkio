'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { BoundingBox, Camera, CrosshairSimple, DownloadSimple, LineSegment, MagnifyingGlassMinus, MagnifyingGlassPlus, Minus, Ruler, Trash, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { EmptyState as NoResults } from '@/components/shared';
import { ImageInfo, MeasurementMode, Measurement, Point, CalibrationReference, CalibrationUnit, parseDistance, ZOOM_MIN, MEASUREMENT_COLORS, distanceBetween, formatPixels, getMeasurementLabel, drawLabel, rectFromPoints, MeasurementShape, ZOOM_MAX, isCalibrationUnit, formatNumber, getMeasurementDetails } from '../lib/measurement';
import { EmptyState } from './screen-ruler-empty';
import { ToolButton } from './tool-button';
import { RulerStrip } from './ruler-strip';

export function ScreenRuler() {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);

    const [imageSrc, setImageSrc] = useState<string | null>(null);
    const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
    const [mode, setMode] = useState<MeasurementMode>('line');
    const [zoom, setZoom] = useState(1);
    const [measurements, setMeasurements] = useState<Measurement[]>([]);
    // A draft exists exactly while a measurement is being drawn.
    const [draft, setDraft] = useState<{
        shape: MeasurementMode;
        start: Point;
        end: Point;
        color: string;
    } | null>(null);
    const [cursorPoint, setCursorPoint] = useState<Point | null>(null);
    const [calibrationReference, setCalibrationReference] = useState<CalibrationReference | null>(null);
    const [knownDistance, setKnownDistance] = useState('10');
    const [unit, setUnit] = useState<CalibrationUnit>('cm');
    const [isCapturing, setIsCapturing] = useState(false);

    const distance = parseDistance(knownDistance);
    const unitPerPixel = calibrationReference && distance !== null
        ? distance / calibrationReference.pixels
        : null;

    const displayWidth = imageInfo ? imageInfo.width * zoom : 0;
    const displayHeight = imageInfo ? imageInfo.height * zoom : 0;

    const loadImageSource = useCallback((source: string, name: string) => {
        const image = new window.Image();
        image.onload = () => {
            setImageSrc(source);
            setImageInfo({
                name,
                width: image.naturalWidth,
                height: image.naturalHeight,
            });
            setMeasurements([]);
            setCalibrationReference(null);
            setDraft(null);
            setCursorPoint(null);
            setMode('line');
            // Wide captures start scaled down so they fit the workspace.
            setZoom(Math.max(ZOOM_MIN, Math.min(1, Number((900 / image.naturalWidth).toFixed(2)))));
        };
        image.onerror = () => {
            toast.error('Unable to load that image');
        };
        image.src = source;
    }, []);

    const loadFile = useCallback((file: File) => {
        if (!file.type.startsWith('image/')) {
            toast.error('Please choose an image file');
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                loadImageSource(reader.result, file.name);
            }
        };
        reader.onerror = () => toast.error('Unable to read that image');
        reader.readAsDataURL(file);
    }, [loadImageSource]);

    const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            loadFile(file);
        }
        event.target.value = '';
    }, [loadFile]);

    const captureScreen = useCallback(async () => {
        if (!navigator.mediaDevices?.getDisplayMedia) {
            toast.error('Screen capture is not available in this browser');
            return;
        }

        let stream: MediaStream | null = null;
        setIsCapturing(true);

        try {
            stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: false,
            });

            const video = document.createElement('video');
            video.srcObject = stream;
            video.muted = true;
            await video.play();
            // A timer, because animation frames pause while this tab is in the background.
            await new Promise((resolve) => setTimeout(resolve, 100));

            const width = video.videoWidth;
            const height = video.videoHeight;
            if (!width || !height) {
                throw new Error('Screen capture returned an empty frame');
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                throw new Error('Canvas is unavailable');
            }
            ctx.drawImage(video, 0, 0, width, height);
            loadImageSource(canvas.toDataURL('image/png'), 'screen-capture.png');
            toast.success('Screen captured');
        } catch (error) {
            if (error instanceof DOMException && error.name === 'NotAllowedError') {
                toast.error('Screen capture was cancelled');
            } else {
                toast.error(error instanceof Error ? error.message : 'Unable to capture the screen');
            }
        } finally {
            stream?.getTracks().forEach((track) => track.stop());
            setIsCapturing(false);
        }
    }, [loadImageSource]);

    useEffect(() => {
        const handlePaste = (event: ClipboardEvent) => {
            const file = Array.from(event.clipboardData?.files ?? []).find((item) =>
                item.type.startsWith('image/'),
            );

            if (file) {
                event.preventDefault();
                loadFile(file);
                toast.success('Image pasted');
            }
        };

        window.addEventListener('paste', handlePaste);
        return () => window.removeEventListener('paste', handlePaste);
    }, [loadFile]);

    const getPointFromEvent = useCallback((event: React.PointerEvent<HTMLDivElement>): Point | null => {
        if (!stageRef.current || !imageInfo) return null;

        const rect = stageRef.current.getBoundingClientRect();
        const x = (event.clientX - rect.left) / zoom;
        const y = (event.clientY - rect.top) / zoom;

        return {
            x: Math.max(0, Math.min(imageInfo.width, x)),
            y: Math.max(0, Math.min(imageInfo.height, y)),
        };
    }, [imageInfo, zoom]);

    const handlePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0 || !event.isPrimary) return;
        const point = getPointFromEvent(event);
        if (!point) return;

        event.currentTarget.setPointerCapture(event.pointerId);
        const color = MEASUREMENT_COLORS[measurements.length % MEASUREMENT_COLORS.length];
        setDraft({
            shape: mode,
            start: point,
            end: point,
            color: mode === 'calibrate' ? '#F97316' : color,
        });
    }, [getPointFromEvent, measurements.length, mode]);

    const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
        if (!event.isPrimary) return;
        const point = getPointFromEvent(event);
        setCursorPoint(point);

        if (!point) return;
        setDraft((current) => current ? { ...current, end: point } : null);
    }, [getPointFromEvent]);

    const handlePointerLeave = useCallback(() => {
        if (!draft) {
            setCursorPoint(null);
        }
    }, [draft]);

    const handlePointerUp = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
        if (!event.isPrimary || !draft) return;
        setDraft(null);

        const { shape, start, color } = draft;
        const end = getPointFromEvent(event) ?? draft.end;
        const pixels = distanceBetween(start, end);
        if (pixels < 3) return;

        if (shape === 'calibrate') {
            setCalibrationReference({ start, end, pixels });
            toast.success(`Calibration reference set to ${formatPixels(pixels)}`);
            return;
        }

        setMeasurements((items) => [
            ...items,
            { id: (items[items.length - 1]?.id ?? 0) + 1, shape, start, end, color },
        ]);
    }, [draft, getPointFromEvent]);

    const handlePointerCancel = useCallback(() => {
        setDraft(null);
    }, []);

    const removeMeasurement = useCallback((id: number) => {
        setMeasurements((items) => items.filter((item) => item.id !== id));
    }, []);

    const resetWorkspace = useCallback(() => {
        setImageSrc(null);
        setImageInfo(null);
        setMeasurements([]);
        setCalibrationReference(null);
        setDraft(null);
        setCursorPoint(null);
        setZoom(1);
    }, []);

    const exportImage = useCallback(() => {
        if (!imageRef.current || !imageInfo) return;

        const canvas = document.createElement('canvas');
        canvas.width = imageInfo.width;
        canvas.height = imageInfo.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            toast.error('Unable to export image');
            return;
        }

        ctx.drawImage(imageRef.current, 0, 0, imageInfo.width, imageInfo.height);

        const scale = Math.max(1, imageInfo.width / 1600);

        measurements.forEach((measurement) => {
            ctx.save();
            ctx.strokeStyle = measurement.color;
            ctx.fillStyle = measurement.color;
            ctx.lineWidth = 2 * scale;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            const label = getMeasurementLabel(measurement, unitPerPixel, unit);
            if (measurement.shape === 'line') {
                const { start, end } = measurement;
                ctx.beginPath();
                ctx.moveTo(start.x, start.y);
                ctx.lineTo(end.x, end.y);
                ctx.stroke();
                for (const point of [start, end]) {
                    ctx.beginPath();
                    ctx.arc(point.x, point.y, 4 * scale, 0, Math.PI * 2);
                    ctx.fill();
                }
                drawLabel(ctx, label, (start.x + end.x) / 2, (start.y + end.y) / 2, measurement.color, scale);
            } else {
                const rect = rectFromPoints(measurement.start, measurement.end);
                ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
                drawLabel(ctx, label, rect.x + rect.width / 2, rect.y, measurement.color, scale);
            }

            ctx.restore();
        });

        canvas.toBlob((blob) => {
            if (!blob) {
                toast.error('This image is too large to export');
                return;
            }
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'screen-ruler-measurement.png';
            link.click();
            // Revoking in the same tick cancels the download in some browsers.
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }, 'image/png');
    }, [imageInfo, measurements, unit, unitPerPixel]);

    const renderedItems = useMemo(() => {
        const allItems: Array<{
            id: string | number;
            shape: MeasurementShape | 'calibrate';
            start: Point;
            end: Point;
            color: string;
            label: string;
            isDraft?: boolean;
        }> = measurements.map((measurement) => ({
            id: measurement.id,
            shape: measurement.shape,
            start: measurement.start,
            end: measurement.end,
            color: measurement.color,
            label: getMeasurementLabel(measurement, unitPerPixel, unit),
        }));

        if (calibrationReference) {
            allItems.push({
                id: 'calibration-reference',
                shape: 'calibrate',
                start: calibrationReference.start,
                end: calibrationReference.end,
                color: '#F97316',
                label: unitPerPixel
                    ? `${knownDistance || '0'} ${unit} reference`
                    : `${formatPixels(calibrationReference.pixels)} reference`,
            });
        }

        if (draft) {
            allItems.push({
                id: 'draft',
                shape: draft.shape,
                start: draft.start,
                end: draft.end,
                color: draft.color,
                label:
                    draft.shape === 'calibrate'
                        ? formatPixels(distanceBetween(draft.start, draft.end))
                        : getMeasurementLabel(
                            { shape: draft.shape, start: draft.start, end: draft.end },
                            unitPerPixel,
                            unit,
                        ),
                isDraft: true,
            });
        }

        return allItems;
    }, [calibrationReference, draft, knownDistance, measurements, unit, unitPerPixel]);

    const handleDrop = (event: React.DragEvent) => {
        // Without this the browser opens the dropped file and the workspace is lost.
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file) loadFile(file);
    };

    if (!imageSrc || !imageInfo) {
        return (
            <div onDragOver={(event) => event.preventDefault()} onDrop={handleDrop}>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                />
                <EmptyState
                    onCapture={captureScreen}
                    onUploadClick={() => fileInputRef.current?.click()}
                    isCapturing={isCapturing}
                />
            </div>
        );
    }

    return (
        <div
            className="space-y-4"
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
        >
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
            />

            <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-2">
                    <ToolButton
                        active={mode === 'line'}
                        icon={LineSegment}
                        label="Line"
                        onClick={() => setMode('line')}
                    />
                    <ToolButton
                        active={mode === 'box'}
                        icon={BoundingBox}
                        label="Box"
                        onClick={() => setMode('box')}
                    />
                    <ToolButton
                        active={mode === 'calibrate'}
                        icon={CrosshairSimple}
                        label="Calibrate"
                        onClick={() => setMode('calibrate')}
                    />
                </div>

                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={captureScreen}
                        disabled={isCapturing}
                        className="gap-2"
                    >
                        <Camera className="w-4 h-4" weight="duotone" />
                        Capture
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        className="gap-2"
                    >
                        <UploadSimple className="w-4 h-4" weight="duotone" />
                        Replace
                    </Button>
                    <Button
                        type="button"
                        onClick={exportImage}
                        disabled={measurements.length === 0}
                        className="gap-2"
                    >
                        <DownloadSimple className="w-4 h-4" weight="duotone" />
                        Export
                    </Button>
                </div>
            </div>

            <div className="grid lg:grid-cols-[1fr_320px] gap-4">
                <div className="rounded-xl border border-gray-200 bg-gray-100 overflow-hidden">
                    <div className="overflow-auto max-h-[72vh] scrollbar-themed">
                        <div
                            className="grid"
                            style={{
                                gridTemplateColumns: `36px ${displayWidth}px`,
                                gridTemplateRows: `28px ${displayHeight}px`,
                                width: displayWidth + 36,
                                height: displayHeight + 28,
                            }}
                        >
                            <div className="sticky top-0 left-0 z-30 bg-gray-100 border-r border-b border-gray-200" />
                            <div className="sticky top-0 z-20">
                                <RulerStrip orientation="horizontal" size={imageInfo.width} zoom={zoom} />
                            </div>
                            <div className="sticky left-0 z-20">
                                <RulerStrip orientation="vertical" size={imageInfo.height} zoom={zoom} />
                            </div>
                            <div
                                ref={stageRef}
                                className="relative bg-white overflow-hidden touch-none"
                                style={{
                                    width: displayWidth,
                                    height: displayHeight,
                                    cursor: mode === 'calibrate' ? 'crosshair' : 'cell',
                                }}
                                onPointerDown={handlePointerDown}
                                onPointerMove={handlePointerMove}
                                onPointerUp={handlePointerUp}
                                onPointerCancel={handlePointerCancel}
                                onPointerLeave={handlePointerLeave}
                            >
                                <Image
                                    ref={imageRef}
                                    src={imageSrc}
                                    alt={imageInfo.name}
                                    width={imageInfo.width}
                                    height={imageInfo.height}
                                    unoptimized
                                    loading="eager"
                                    draggable={false}
                                    className="block max-w-none pointer-events-none select-none"
                                    style={{
                                        width: displayWidth,
                                        height: displayHeight,
                                    }}
                                />
                                <svg
                                    className="absolute inset-0 pointer-events-none"
                                    width={displayWidth}
                                    height={displayHeight}
                                >
                                    {cursorPoint && (
                                        <g opacity="0.35">
                                            <line
                                                x1={0}
                                                y1={cursorPoint.y * zoom}
                                                x2={displayWidth}
                                                y2={cursorPoint.y * zoom}
                                                stroke="#0284C7"
                                                strokeWidth={1}
                                            />
                                            <line
                                                x1={cursorPoint.x * zoom}
                                                y1={0}
                                                x2={cursorPoint.x * zoom}
                                                y2={displayHeight}
                                                stroke="#0284C7"
                                                strokeWidth={1}
                                            />
                                        </g>
                                    )}

                                    {renderedItems.map((item) => {
                                        const start = {
                                            x: item.start.x * zoom,
                                            y: item.start.y * zoom,
                                        };
                                        const end = {
                                            x: item.end.x * zoom,
                                            y: item.end.y * zoom,
                                        };
                                        const labelX = item.shape === 'box'
                                            ? (Math.min(item.start.x, item.end.x) + Math.abs(item.end.x - item.start.x) / 2) * zoom
                                            : (start.x + end.x) / 2;
                                        const labelY = item.shape === 'box'
                                            ? Math.min(item.start.y, item.end.y) * zoom
                                            : (start.y + end.y) / 2;
                                        const labelWidth = Math.min(
                                            Math.max(70, item.label.length * 7 + 14),
                                            Math.max(70, displayWidth - 12),
                                        );
                                        const labelLeft = Math.min(
                                            Math.max(6, labelX - labelWidth / 2),
                                            Math.max(6, displayWidth - labelWidth - 6),
                                        );
                                        const labelTop = Math.min(
                                            Math.max(6, labelY - 32),
                                            Math.max(6, displayHeight - 30),
                                        );

                                        if (item.shape === 'box') {
                                            const rect = rectFromPoints(item.start, item.end);
                                            return (
                                                <g key={item.id} opacity={item.isDraft ? 0.75 : 1}>
                                                    <rect
                                                        x={rect.x * zoom}
                                                        y={rect.y * zoom}
                                                        width={rect.width * zoom}
                                                        height={rect.height * zoom}
                                                        fill={`${item.color}17`}
                                                        stroke={item.color}
                                                        strokeWidth={2}
                                                        strokeDasharray={item.isDraft ? '6 5' : undefined}
                                                    />
                                                    <rect
                                                        x={labelLeft}
                                                        y={labelTop}
                                                        width={labelWidth}
                                                        height={24}
                                                        rx={6}
                                                        fill="rgba(255,255,255,0.94)"
                                                        stroke={item.color}
                                                    />
                                                    <text
                                                        x={labelLeft + 7}
                                                        y={labelTop + 17}
                                                        fill="#111827"
                                                        fontSize={12}
                                                        fontWeight={600}
                                                    >
                                                        {item.label}
                                                    </text>
                                                </g>
                                            );
                                        }

                                        return (
                                            <g key={item.id} opacity={item.isDraft ? 0.75 : 1}>
                                                <line
                                                    x1={start.x}
                                                    y1={start.y}
                                                    x2={end.x}
                                                    y2={end.y}
                                                    stroke={item.color}
                                                    strokeWidth={item.shape === 'calibrate' ? 2.5 : 2}
                                                    strokeDasharray={item.shape === 'calibrate' || item.isDraft ? '6 5' : undefined}
                                                    strokeLinecap="round"
                                                />
                                                <circle cx={start.x} cy={start.y} r={4} fill={item.color} />
                                                <circle cx={end.x} cy={end.y} r={4} fill={item.color} />
                                                <rect
                                                    x={labelLeft}
                                                    y={labelTop}
                                                    width={labelWidth}
                                                    height={24}
                                                    rx={6}
                                                    fill="rgba(255,255,255,0.94)"
                                                    stroke={item.color}
                                                />
                                                <text
                                                    x={labelLeft + 7}
                                                    y={labelTop + 17}
                                                    fill="#111827"
                                                    fontSize={12}
                                                    fontWeight={600}
                                                >
                                                    {item.label}
                                                </text>
                                            </g>
                                        );
                                    })}
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>

                <aside className="space-y-4">
                    <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-4">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h2 className="font-semibold text-ink">Workspace</h2>
                                <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">
                                    {imageInfo.name}
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                title="Clear image"
                                    aria-label="Clear image"
                                onClick={resetWorkspace}
                            >
                                <Trash className="w-4 h-4" weight="duotone" />
                            </Button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-sm">
                            <div className="rounded-lg bg-gray-50 p-3">
                                <p className="text-xs text-gray-600">Image</p>
                                <p className="font-mono text-ink mt-1">
                                    {imageInfo.width} x {imageInfo.height}
                                </p>
                            </div>
                            <div className="rounded-lg bg-gray-50 p-3">
                                <p className="text-xs text-gray-600">Pointer</p>
                                <p className="font-mono text-ink mt-1">
                                    {cursorPoint
                                        ? `${Math.round(cursorPoint.x)}, ${Math.round(cursorPoint.y)}`
                                        : '0, 0'}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold text-gray-600">
                                    Zoom
                                </Label>
                                <span className="text-xs font-mono text-gray-600">
                                    {Math.round(zoom * 100)}%
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    title="Zoom out"
                                    aria-label="Zoom out"
                                    onClick={() => setZoom((value) => Math.max(ZOOM_MIN, Number((value - 0.1).toFixed(2))))}
                                    className="w-11 h-11 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50"
                                >
                                    <MagnifyingGlassMinus className="w-4 h-4" weight="duotone" />
                                </button>
                                <Slider
                                    value={[zoom]}
                                    min={ZOOM_MIN}
                                    max={ZOOM_MAX}
                                    step={0.05}
                                    onValueChange={(value) => setZoom(value[0])}
                                />
                                <button
                                    type="button"
                                    title="Zoom in"
                                    aria-label="Zoom in"
                                    onClick={() => setZoom((value) => Math.min(ZOOM_MAX, Number((value + 0.1).toFixed(2))))}
                                    className="w-11 h-11 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50"
                                >
                                    <MagnifyingGlassPlus className="w-4 h-4" weight="duotone" />
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-4">
                        <div className="flex items-center gap-2">
                            <CrosshairSimple className="w-5 h-5 text-primary" weight="duotone" />
                            <h2 className="font-semibold text-ink">Calibration</h2>
                        </div>

                        <div className="grid grid-cols-[1fr_88px] gap-2">
                            <div className="space-y-2">
                                <Label htmlFor="known-distance" className="text-xs text-gray-600">
                                    Known distance
                                </Label>
                                <Input
                                    id="known-distance"
                                    value={knownDistance}
                                    onChange={(event) => setKnownDistance(event.target.value)}
                                    inputMode="decimal"
                                    placeholder="10"
                                    aria-invalid={distance === null}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="unit" className="text-xs text-gray-600">
                                    Unit
                                </Label>
                                <select
                                    id="unit"
                                    value={unit}
                                    onChange={(event) => {
                                        if (isCalibrationUnit(event.target.value)) setUnit(event.target.value);
                                    }}
                                    className="field w-full border-input bg-background text-sm"
                                >
                                    <option value="mm">mm</option>
                                    <option value="cm">cm</option>
                                    <option value="in">in</option>
                                </select>
                            </div>
                        </div>

                        <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
                            {calibrationReference ? (
                                <div className="space-y-1">
                                    <p>
                                        Reference: <span className="font-mono text-ink">{formatPixels(calibrationReference.pixels)}</span>
                                    </p>
                                    <p>
                                        Scale:{' '}
                                        <span className="font-mono text-ink">
                                            {unitPerPixel ? `${formatNumber(unitPerPixel)} ${unit}/px` : 'Enter a distance above 0'}
                                        </span>
                                    </p>
                                </div>
                            ) : (
                                <p>Choose Calibrate, then draw across a known length</p>
                            )}
                        </div>
                    </div>

                    <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Ruler className="w-5 h-5 text-primary" weight="duotone" />
                                <h2 className="font-semibold text-ink">Measurements</h2>
                            </div>
                            <span className="text-xs font-mono text-gray-600">
                                {measurements.length}
                            </span>
                        </div>

                        {measurements.length === 0 ? (
                            <NoResults className="min-h-16 py-4">No measurements yet</NoResults>
                        ) : (
                            <div className="space-y-2 max-h-[280px] overflow-auto pr-1 scrollbar-themed">
                                {measurements.map((measurement) => {
                                    const details = getMeasurementDetails(measurement, unitPerPixel, unit);
                                    return (
                                        <div
                                            key={measurement.id}
                                            className="rounded-lg border border-gray-200 p-3 flex items-start gap-3"
                                        >
                                            <span
                                                className="mt-1 h-3 w-3 rounded-full shrink-0"
                                                style={{ backgroundColor: measurement.color }}
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className="text-sm font-semibold text-ink">
                                                        M{measurement.id}
                                                    </p>
                                                    <span className="text-xs text-gray-600">
                                                        {measurement.shape}
                                                    </span>
                                                </div>
                                                <p className="text-sm font-mono text-ink mt-1">
                                                    {details.primary}
                                                </p>
                                                <p className="text-xs text-gray-600 mt-0.5">
                                                    {details.secondary}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                title="Delete measurement"
                                    aria-label="Delete measurement"
                                                onClick={() => removeMeasurement(measurement.id)}
                                                className="w-11 h-11 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:text-error-600 hover:bg-error-50 hover:border-error-500/20"
                                            >
                                                <Trash className="w-4 h-4" weight="duotone" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <div className="grid">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setMeasurements([])}
                                disabled={measurements.length === 0}
                                className="gap-2"
                            >
                                <Minus className="w-4 h-4" weight="duotone" />
                                Clear
                            </Button>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}
