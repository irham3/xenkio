'use client';

import Image from 'next/image';
import { Slider } from '@/components/ui/slider';
import { Choices } from '@/components/tools/spread';
import { ZOOM_MIN, ZOOM_MAX, isCalibrationUnit, formatPixels, formatNumber } from '../lib/measurement';
import { useScreenRuler } from '../hooks/use-screen-ruler';
import { EmptyState } from './screen-ruler-empty';
import { RulerStrip } from './ruler-strip';
import { MeasurementOverlay } from './measurement-overlay';
import { MeasurementList } from './measurement-list';

const MODES = [
    { value: 'line', label: 'Line' },
    { value: 'box', label: 'Box' },
    { value: 'calibrate', label: 'Calibrate' },
] as const;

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
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                <EmptyState
                    onCapture={captureScreen}
                    onUploadClick={() => fileInputRef.current?.click()}
                    isCapturing={isCapturing}
                />
            </div>
        );
    }

    return (
        <div className="space-y-4" onDragOver={(event) => event.preventDefault()} onDrop={handleDrop}>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />

            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <Choices legend="Measure with" name="ruler-mode" value={mode} options={MODES} onChange={setMode} />
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <button type="button" onClick={captureScreen} disabled={isCapturing} className="link-action">
                        Capture
                    </button>
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="link-action">
                        Replace
                    </button>
                    <button type="button" onClick={resetWorkspace} className="link-action">
                        Clear image
                    </button>
                    <button
                        type="button"
                        onClick={exportImage}
                        disabled={measurements.length === 0}
                        className="btn-primary"
                    >
                        Export
                    </button>
                </div>
            </div>

            <div className="grid min-[54rem]:grid-cols-[minmax(0,1fr)_300px] gap-6">
                <div className="border border-gray-300 bg-gray-100 overflow-hidden min-[54rem]:sticky min-[54rem]:top-24 min-[54rem]:self-start">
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
                                className="relative bg-surface overflow-hidden touch-none"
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

                <aside className="space-y-6">
                    <section>
                        <p className="break-all text-ink">{imageInfo.name}</p>
                        <p className="text-gray-600">
                            <span className="font-mono">
                                {imageInfo.width} x {imageInfo.height}
                            </span>{' '}
                            pixels, pointer at{' '}
                            <span className="font-mono">
                                {cursorPoint ? `${Math.round(cursorPoint.x)}, ${Math.round(cursorPoint.y)}` : '0, 0'}
                            </span>
                        </p>

                        <p className="mt-3 text-ink">Zoom {Math.round(zoom * 100)}%</p>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                aria-label="Zoom out"
                                onClick={() => setZoom((value) => Math.max(ZOOM_MIN, Number((value - 0.1).toFixed(2))))}
                                className="size-11 shrink-0 cursor-pointer text-2xl text-ink hover:bg-washi-deep"
                            >
                                −
                            </button>
                            <Slider
                                aria-label="Zoom"
                                value={[zoom]}
                                min={ZOOM_MIN}
                                max={ZOOM_MAX}
                                step={0.05}
                                onValueChange={(value) => setZoom(value[0])}
                            />
                            <button
                                type="button"
                                aria-label="Zoom in"
                                onClick={() => setZoom((value) => Math.min(ZOOM_MAX, Number((value + 0.1).toFixed(2))))}
                                className="size-11 shrink-0 cursor-pointer text-2xl text-ink hover:bg-washi-deep"
                            >
                                +
                            </button>
                        </div>
                    </section>

                    <section aria-labelledby="calibration-heading" className="space-y-3">
                        <h2 id="calibration-heading" className="text-lg font-semibold text-ink">
                            Calibration
                        </h2>
                        <div className="grid grid-cols-[1fr_96px] gap-3">
                            <label className="block text-ink">
                                Known distance
                                <input
                                    value={knownDistance}
                                    onChange={(event) => setKnownDistance(event.target.value)}
                                    inputMode="decimal"
                                    placeholder="10"
                                    aria-invalid={distance === null}
                                    className="field mt-1 w-full"
                                />
                            </label>
                            <label className="block text-ink">
                                Unit
                                <select
                                    value={unit}
                                    onChange={(event) => {
                                        if (isCalibrationUnit(event.target.value)) setUnit(event.target.value);
                                    }}
                                    className="field mt-1 w-full"
                                >
                                    <option value="mm">mm</option>
                                    <option value="cm">cm</option>
                                    <option value="in">in</option>
                                </select>
                            </label>
                        </div>
                        {calibrationReference ? (
                            <p className="text-gray-600">
                                Reference{' '}
                                <span className="font-mono text-ink">{formatPixels(calibrationReference.pixels)}</span>,
                                scale{' '}
                                <span className="font-mono text-ink">
                                    {unitPerPixel
                                        ? `${formatNumber(unitPerPixel)} ${unit}/px`
                                        : 'Enter a distance above 0'}
                                </span>
                            </p>
                        ) : (
                            <p className="text-gray-600">Choose Calibrate, then draw across a known length</p>
                        )}
                    </section>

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
