'use client';

import { Switch } from '@/components/ui/switch';
import React from 'react';
import { Slider } from '@/components/ui/slider';
import { Minus, Plus, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { AddFiles } from '@/components/tools/start-sheet';
import { TextInputOverlay } from './text-input-overlay';
import { AnnotatorToolbar } from './annotator-toolbar';
import { AnnotatorUpload } from './annotator-upload';
import { useAnnotator } from '../hooks/use-annotator';
import { COLOR_PRESETS } from '../constants';

export default function ImageAnnotator() {
    const {
        imageSrc,
        fileName,
        annotations,
        canUndo,
        canRedo,
        undo,
        redo,
        activeTool,
        selectTool,
        activeColor,
        setActiveColor,
        strokeWidth,
        setStrokeWidth,
        fontSize,
        setFontSize,
        fillShape,
        setFillShape,
        fillOpacity,
        setFillOpacity,
        zoom,
        zoomIn,
        zoomOut,
        textInput,
        cancelText,
        handleTextSubmit,
        canvasRef,
        containerRef,
        cursor,
        handlePointerDown,
        handlePointerMove,
        handlePointerUp,
        handlePointerCancel,
        clearAll,
        handleDownload,
        dropzone,
        handleFile,
    } = useAnnotator();

    if (!imageSrc) {
        return <AnnotatorUpload dropzone={dropzone} onFile={handleFile} />;
    }

    return (
        <div className="flex w-full flex-col min-[54rem]:flex-row min-[54rem]:items-start gap-4">
            <AnnotatorToolbar
                activeTool={activeTool}
                onSelectTool={selectTool}
                onUndo={undo}
                onRedo={redo}
                canUndo={canUndo}
                canRedo={canRedo}
                onZoomIn={zoomIn}
                onZoomOut={zoomOut}
            />

            {/* ── Canvas area ───────────────────────────────────────────────── */}
            <div
                ref={containerRef}
                className="flex min-w-0 flex-1 items-start justify-start self-stretch overflow-auto bg-[url('/transparent-grid.svg')] p-4 min-[54rem]:sticky min-[54rem]:top-24 min-[54rem]:max-h-[calc(100vh-7rem)] min-[54rem]:self-start"
                style={{ minHeight: '500px' }}
            >
                <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top left', position: 'relative' }}>
                    <canvas
                        ref={canvasRef}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerCancel}
                        className="block shadow-medium rounded-sm"
                        style={{ cursor, maxWidth: '100%', touchAction: 'none' }}
                        role="img"
                        aria-label={`Annotation canvas for ${fileName}, ${annotations.length} annotations`}
                    />
                    {textInput && (
                        <TextInputOverlay
                            position={textInput}
                            color={activeColor}
                            fontSize={fontSize}
                            onSubmit={handleTextSubmit}
                            onCancel={cancelText}
                        />
                    )}
                </div>
            </div>

            {/* ── Settings panel ────────────────────────────────────────────── */}
            <div className="h-fit w-full space-y-5 min-[54rem]:sticky min-[54rem]:top-24 min-[54rem]:w-60">
                <h2 className="text-xl font-semibold text-ink">Settings</h2>

                {/* Colour presets */}
                <div className="space-y-2">
                    <p className="font-medium text-ink">Color</p>
                    <div className="flex flex-wrap gap-2">
                        {COLOR_PRESETS.map((c) => (
                            <button
                                key={c}
                                type="button"
                                onClick={() => setActiveColor(c)}
                                title={c}
                                aria-label={`Color ${c}`}
                                aria-pressed={activeColor.toLowerCase() === c.toLowerCase()}
                                className={cn(
                                    'w-8 h-8 rounded-full border-2 cursor-pointer',
                                    activeColor === c ? 'border-white ring-2 ring-primary' : 'border-transparent',
                                )}
                                style={{
                                    backgroundColor: c,
                                    outline: c === '#FFFFFF' ? '1px solid #d1d5db' : undefined,
                                }}
                            />
                        ))}
                    </div>
                    <input
                        type="color"
                        value={activeColor}
                        onChange={(e) => setActiveColor(e.target.value)}
                        className="w-full h-11 rounded-xl cursor-pointer border border-gray-300 bg-surface p-1"
                        title="Custom color"
                        aria-label="Custom color"
                    />
                </div>

                {/* Stroke width */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <p className="font-medium text-ink">Stroke</p>
                        <span className="text-ink tabular-nums">{strokeWidth}px</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Minus className="w-3 h-3 text-gray-500" weight="bold" />
                        <Slider
                            value={[strokeWidth]}
                            min={1}
                            max={20}
                            step={1}
                            onValueChange={(v) => setStrokeWidth(v[0])}
                            className="cursor-pointer"
                        />
                        <Plus className="w-3 h-3 text-gray-500" weight="bold" />
                    </div>
                </div>

                {/* Font size (text tool only) */}
                {activeTool === 'text' && (
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <p className="font-medium text-ink">Font size</p>
                            <span className="text-ink tabular-nums">{fontSize}px</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Minus className="w-3 h-3 text-gray-500" weight="bold" />
                            <Slider
                                value={[fontSize]}
                                min={10}
                                max={120}
                                step={2}
                                onValueChange={(v) => setFontSize(v[0])}
                                className="cursor-pointer"
                            />
                            <Plus className="w-3 h-3 text-gray-500" weight="bold" />
                        </div>
                    </div>
                )}

                {/* Fill (shape tools only) */}
                {(activeTool === 'rectangle' || activeTool === 'ellipse') && (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span id="annotator-fill-label" className="font-medium text-ink">
                                Fill shape
                            </span>
                            <Switch
                                aria-labelledby="annotator-fill-label"
                                checked={fillShape}
                                onCheckedChange={setFillShape}
                            />
                        </div>
                        {fillShape && (
                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <p className="font-medium text-ink">Fill opacity</p>
                                    <span className="text-ink tabular-nums">{Math.round(fillOpacity * 100)}%</span>
                                </div>
                                <Slider
                                    value={[fillOpacity]}
                                    min={0.05}
                                    max={1}
                                    step={0.05}
                                    onValueChange={(v) => setFillOpacity(v[0])}
                                    className="cursor-pointer"
                                />
                            </div>
                        )}
                    </div>
                )}

                <div className="space-y-1 border-t border-dashed border-gray-300 pt-4 text-gray-600">
                    <p className="flex justify-between">
                        Zoom <span className="tabular-nums">{Math.round(zoom * 100)}%</span>
                    </p>
                    <p className="flex justify-between">
                        Annotations <span className="tabular-nums">{annotations.length}</span>
                    </p>
                    <button
                        type="button"
                        onClick={clearAll}
                        disabled={annotations.length === 0}
                        className="link-action disabled:opacity-50"
                    >
                        Clear all
                    </button>
                </div>

                {/* Download */}
                <button type="button" onClick={handleDownload} className="btn-primary">
                    <DownloadSimple className="size-4" weight="bold" />
                    Download
                </button>
                <AddFiles dropzone={dropzone} label="Choose another image" />
            </div>
        </div>
    );
}
