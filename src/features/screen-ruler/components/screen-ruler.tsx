'use client';

import Image from 'next/image';
import { BoundingBox, Camera, CrosshairSimple, DownloadSimple, LineSegment, MagnifyingGlassMinus, MagnifyingGlassPlus, Trash, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { ZOOM_MIN, ZOOM_MAX, isCalibrationUnit, formatPixels, formatNumber } from '../lib/measurement';
import { useScreenRuler } from '../hooks/use-screen-ruler';
import { EmptyState } from './screen-ruler-empty';
import { ToolButton } from './tool-button';
import { RulerStrip } from './ruler-strip';
import { MeasurementOverlay } from './measurement-overlay';
import { MeasurementList } from './measurement-list';

export function ScreenRuler() {
    const {
        fileInputRef,
        imageRef,
        stageRef,
        imageSrc,
        imageInfo,
        mode,
        setMode,
        zoom,
        setZoom,
        measurements,
        cursorPoint,
        calibrationReference,
        knownDistance,
        setKnownDistance,
        unit,
        setUnit,
        isCapturing,
        distance,
        unitPerPixel,
        displayWidth,
        displayHeight,
        renderedItems,
        handleFileChange,
        captureScreen,
        handlePointerDown,
        handlePointerMove,
        handlePointerUp,
        handlePointerCancel,
        handlePointerLeave,
        removeMeasurement,
        clearMeasurements,
        resetWorkspace,
        exportImage,
        handleDrop,
    } = useScreenRuler();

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
                                <MeasurementOverlay
                                    items={renderedItems}
                                    cursorPoint={cursorPoint}
                                    zoom={zoom}
                                    displayWidth={displayWidth}
                                    displayHeight={displayHeight}
                                />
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


                    <MeasurementList
                        measurements={measurements}
                        unitPerPixel={unitPerPixel}
                        unit={unit}
                        onRemove={removeMeasurement}
                        onClear={clearMeasurements}
                    />
                </aside>
            </div>
        </div>
    );
}
