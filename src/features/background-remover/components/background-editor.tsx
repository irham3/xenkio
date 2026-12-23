'use client';

import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useBackgroundEditor } from '../hooks/use-background-editor';
import { EditorHeader } from './editor-header';
import { ZoomControl } from './zoom-control';
import { ManualControls } from './manual-controls';
import { BackgroundPanel } from './background-panel';

interface BackgroundEditorProps {
    originalUrl: string;
    resultUrl: string;
    onSave: (blob: Blob) => void;
    onCancel: () => void;
}

export function BackgroundEditor({ originalUrl, resultUrl, onSave, onCancel }: BackgroundEditorProps) {
    const {
        canvasRef,
        containerRef,
        overlayRef,
        activeTab,
        setActiveTab,
        mode,
        setMode,
        tool,
        setTool,
        brushSize,
        setBrushSize,
        tolerance,
        setTolerance,
        connected,
        setConnected,
        selection,
        objectSelect,
        leaveOut,
        setLeaveOut,
        refreshSelection,
        clearSelection,
        applySelection,
        bgType,
        bgValue,
        selectBackground,
        handleBgUpload,
        bgStyle,
        zoom,
        handleZoomIn,
        handleZoomOut,
        handleFitZoom,
        canvasDims,
        scaleFactor,
        cursorPos,
        showCursor,
        startDrawing,
        stopDrawing,
        draw,
        handleMouseMove,
        handleMouseEnter,
        handleMouseLeave,
        undo,
        redo,
        canUndo,
        canRedo,
        handleSave,
    } = useBackgroundEditor({ originalUrl, resultUrl, onSave });

    return (
        <div className="fixed inset-0 z-50 theme-fixed bg-ink flex flex-col select-none">
            {/* Custom Brush Cursor Overlay */}
            {showCursor && activeTab === 'manual' && tool === 'brush' && (
                <div
                    className="pointer-events-none fixed rounded-full border border-white/90 bg-white/20 z-50 -translate-x-1/2 -translate-y-1/2 mix-blend-difference shadow-[0_0_10px_rgba(0,0,0,0.5)]"
                    style={{
                        left: cursorPos.x,
                        top: cursorPos.y,
                        width: brushSize[0] * scaleFactor * zoom,
                        height: brushSize[0] * scaleFactor * zoom,
                    }}
                />
            )}

            <EditorHeader
                activeTab={activeTab}
                onTabChange={setActiveTab}
                onUndo={undo}
                onRedo={redo}
                canUndo={canUndo}
                canRedo={canRedo}
                onCancel={onCancel}
                onSave={handleSave}
            />

            {/* Main Workspace */}
            <div className="flex-1 flex overflow-hidden">
                {/* Canvas Container */}
                <div
                    ref={containerRef}
                    className="flex-1 overflow-auto flex p-4 sm:p-8 theme-fixed bg-ink relative"
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                    style={{ cursor: activeTab !== 'manual' ? 'default' : tool === 'brush' ? 'none' : 'crosshair' }}
                >
                    {/* Canvas Wrapper for Stacking */}
                    <div
                        className="relative z-10 m-auto shrink-0 shadow-medium border border-white/10"
                        style={{
                            width: canvasDims ? canvasDims.width * zoom : 'auto',
                            height: canvasDims ? canvasDims.height * zoom : 'auto',
                        }}
                    >
                        {/* 0. Checkerboard */}
                        <div
                            className="absolute inset-0 opacity-20 pointer-events-none z-0"
                            style={{
                                backgroundImage: `linear-gradient(45deg, #808080 25%, transparent 25%), linear-gradient(-45deg, #808080 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #808080 75%), linear-gradient(-45deg, transparent 75%, #808080 75%)`,
                                backgroundSize: '20px 20px',
                                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                            }}
                        />

                        {/* 1. Dynamic Background Layer */}
                        <div className="absolute inset-0 z-0 bg-contain bg-center bg-no-repeat" style={bgStyle} />

                        {/* The photo itself, faint, so what was removed can be found again */}
                        {activeTab === 'manual' && mode === 'restore' && (
                            <Image src={originalUrl} alt="" fill unoptimized className="opacity-40" />
                        )}

                        {/* 2. Main Editing Canvas (Foreground) */}
                        <canvas
                            ref={canvasRef}
                            onMouseDown={startDrawing}
                            onMouseMove={handleMouseMove}
                            onMouseUp={stopDrawing}
                            onMouseLeave={handleMouseLeave}
                            onMouseEnter={handleMouseEnter}
                            onTouchStart={startDrawing}
                            onTouchMove={draw}
                            onTouchEnd={stopDrawing}
                            className="absolute inset-0 z-10 w-full h-full touch-none"
                            style={{
                                imageRendering: 'auto',
                            }}
                        />

                        {/* 3. Selection preview, drawn on top and never part of the saved image */}
                        <canvas
                            ref={overlayRef}
                            width={canvasDims?.width ?? 300}
                            height={canvasDims?.height ?? 150}
                            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                        />
                    </div>
                </div>
            </div>

            {/* Bottom Controls */}
            <div className="h-auto shrink-0 bg-black/80 border-t border-white/10 flex flex-col relative z-40">
                {/* Main Controls Row */}
                <div
                    className={cn(
                        'flex flex-wrap items-center justify-center gap-4 p-4 sm:gap-8',
                        activeTab === 'manual' && tool !== 'brush' && 'sm:pl-36',
                    )}
                >
                    <ZoomControl
                        zoom={zoom}
                        onZoomIn={handleZoomIn}
                        onZoomOut={handleZoomOut}
                        onFitZoom={handleFitZoom}
                    />

                    {activeTab === 'manual' ? (
                        <ManualControls
                            mode={mode}
                            onModeChange={setMode}
                            tool={tool}
                            onToolChange={setTool}
                            brushSize={brushSize}
                            onBrushSizeChange={setBrushSize}
                            tolerance={tolerance}
                            onToleranceChange={setTolerance}
                            connected={connected}
                            onConnectedChange={setConnected}
                            hasSelection={selection !== null}
                            objectSelect={objectSelect}
                            leaveOut={leaveOut}
                            onLeaveOutChange={setLeaveOut}
                            onRefreshSelection={refreshSelection}
                            onApplySelection={applySelection}
                            onClearSelection={clearSelection}
                        />
                    ) : (
                        <BackgroundPanel
                            bgType={bgType}
                            bgValue={bgValue}
                            onSelect={selectBackground}
                            onUpload={handleBgUpload}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
