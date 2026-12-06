'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Minus, Plus, DownloadSimple, Trash, Gear } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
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
        resetImage,
        handleDownload,
        getRootProps,
        getInputProps,
        isDragActive,
        handleFile,
    } = useAnnotator();

    if (!imageSrc) {
        return (
            <AnnotatorUpload
                rootProps={getRootProps()}
                inputProps={getInputProps()}
                isDragActive={isDragActive}
                onFile={handleFile}
            />
        );
    }

    return (
        <div className="flex w-full flex-col lg:flex-row lg:items-start gap-4">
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
                className="min-w-0 flex-1 self-stretch lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)] bg-[url('/transparent-grid.svg')] rounded-2xl border border-gray-300 overflow-auto flex items-start justify-start p-4"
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
            <div className="panel w-full lg:w-64 p-5 space-y-5 h-fit lg:sticky lg:top-24">
                <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
                    <Gear className="w-5 h-5 text-primary-600" weight="duotone" />
                    <h2 className="font-semibold text-sm text-ink">Settings</h2>
                    <button
                        type="button"
                        title="New image"
                        aria-label="Remove image and start over"
                        onClick={resetImage}
                        className="ml-auto flex h-11 w-11 items-center justify-center rounded-full text-gray-600 hover:text-error-600 hover:bg-error-50 cursor-pointer transition-colors"
                    >
                        <Trash className="w-3.5 h-3.5" weight="duotone" />
                    </button>
                </div>

                {/* Colour presets */}
                <div className="space-y-2">
                    <Label className="text-xs font-semibold text-gray-600">Color</Label>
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
                        <Label className="text-xs font-semibold text-gray-600">Stroke</Label>
                        <span className="text-xs text-gray-700 font-mono bg-washi-deep px-1.5 py-0.5 rounded">
                            {strokeWidth}px
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Minus className="w-3 h-3 text-gray-500" weight="duotone" />
                        <Slider
                            value={[strokeWidth]}
                            min={1}
                            max={20}
                            step={1}
                            onValueChange={(v) => setStrokeWidth(v[0])}
                            className="cursor-pointer"
                        />
                        <Plus className="w-3 h-3 text-gray-500" weight="duotone" />
                    </div>
                </div>

                {/* Font size (text tool only) */}
                {activeTool === 'text' && (
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <Label className="text-xs font-semibold text-gray-600">Font size</Label>
                            <span className="text-xs text-gray-700 font-mono bg-washi-deep px-1.5 py-0.5 rounded">
                                {fontSize}px
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Minus className="w-3 h-3 text-gray-500" weight="duotone" />
                            <Slider
                                value={[fontSize]}
                                min={10}
                                max={120}
                                step={2}
                                onValueChange={(v) => setFontSize(v[0])}
                                className="cursor-pointer"
                            />
                            <Plus className="w-3 h-3 text-gray-500" weight="duotone" />
                        </div>
                    </div>
                )}

                {/* Fill (shape tools only) */}
                {(activeTool === 'rectangle' || activeTool === 'ellipse') && (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <Label id="annotator-fill-label" className="text-xs font-semibold text-gray-600">
                                Fill shape
                            </Label>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={fillShape}
                                aria-labelledby="annotator-fill-label"
                                onClick={() => setFillShape((f) => !f)}
                                className={cn(
                                    'w-10 h-5 rounded-full transition-colors cursor-pointer relative',
                                    fillShape ? 'bg-primary' : 'bg-gray-300',
                                )}
                            >
                                <span
                                    className={cn(
                                        'absolute top-0.5 w-4 h-4 rounded-full bg-surface shadow transition-transform',
                                        fillShape ? 'translate-x-5' : 'translate-x-0.5',
                                    )}
                                />
                            </button>
                        </div>
                        {fillShape && (
                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <Label className="text-xs font-semibold text-gray-600">Fill opacity</Label>
                                    <span className="text-xs text-gray-700 font-mono bg-washi-deep px-1.5 py-0.5 rounded">
                                        {Math.round(fillOpacity * 100)}%
                                    </span>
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

                {/* Zoom display */}
                <div className="flex justify-between items-center text-xs text-gray-600">
                    <span className="font-semibold">Zoom</span>
                    <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded">{Math.round(zoom * 100)}%</span>
                </div>

                {/* Annotation count */}
                <div className="flex justify-between items-center text-xs text-gray-600 pt-1 border-t border-gray-200">
                    <span>Annotations</span>
                    <span className="font-mono">{annotations.length}</span>
                </div>

                {/* Clear button */}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={clearAll}
                    disabled={annotations.length === 0}
                    className="w-full cursor-pointer disabled:opacity-50"
                >
                    <Trash className="w-3.5 h-3.5 mr-2" weight="duotone" />
                    Clear all
                </Button>

                {/* Download */}
                <Button onClick={handleDownload} size="lg" className="w-full cursor-pointer">
                    <DownloadSimple className="w-5 h-5 mr-2" weight="duotone" />
                    Download
                </Button>
            </div>
        </div>
    );
}
