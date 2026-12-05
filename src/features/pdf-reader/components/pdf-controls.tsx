'use client';

import {
    CaretLeft,
    CaretRight,
    MagnifyingGlassPlus,
    MagnifyingGlassMinus,
    Hand,
    CircleNotch,
    ArrowCounterClockwise,
    ArrowsOut,
    ArrowsIn,
} from '@phosphor-icons/react/dist/ssr';

interface PdfControlsProps {
    currentPage: number;
    totalPages: number;
    zoom: number;
    isGestureActive: boolean;
    isGestureLoading: boolean;
    isFullscreen: boolean;
    onPrevPage: () => void;
    onNextPage: () => void;
    onGoToPage: (page: number) => void;
    onZoomChange: (zoom: number) => void;
    onToggleGesture: () => void;
    onToggleFullscreen: () => void;
    onReset: () => void;
}

export function PdfControls({
    currentPage,
    totalPages,
    zoom,
    isGestureActive,
    isGestureLoading,
    isFullscreen,
    onPrevPage,
    onNextPage,
    onGoToPage,
    onZoomChange,
    onToggleGesture,
    onToggleFullscreen,
    onReset,
}: PdfControlsProps) {
    // Committed on Enter or blur, so the field can be cleared while typing.
    function commitPageInput(input: HTMLInputElement): void {
        const value = parseInt(input.value, 10);
        if (!isNaN(value)) {
            onGoToPage(value);
        }
        input.value = String(isNaN(value) ? currentPage : Math.max(1, Math.min(value, totalPages)));
    }

    return (
        <div className="panel flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-3 py-2 sm:justify-between">
            {/* Left: Page navigation */}
            <div className="flex items-center gap-2">
                <button
                    onClick={onPrevPage}
                    disabled={currentPage <= 1}
                    className="flex size-11 items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-washi-deep hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    aria-label="Previous page"
                >
                    <CaretLeft className="w-5 h-5" weight="duotone" />
                </button>

                <div className="flex items-center gap-1.5 text-sm">
                    <input
                        type="number"
                        min={1}
                        max={totalPages}
                        key={currentPage}
                        defaultValue={currentPage}
                        onBlur={(e) => commitPageInput(e.currentTarget)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') commitPageInput(e.currentTarget);
                        }}
                        className="field w-14 px-1 text-center font-mono text-sm"
                        aria-label="Current page"
                    />
                    <span className="text-gray-500">/</span>
                    <span className="font-mono text-gray-600">{totalPages}</span>
                </div>

                <button
                    onClick={onNextPage}
                    disabled={currentPage >= totalPages}
                    className="flex size-11 items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-washi-deep hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    aria-label="Next page"
                >
                    <CaretRight className="w-5 h-5" weight="duotone" />
                </button>
            </div>

            {/* Center: Zoom controls */}
            <div className="flex items-center gap-2">
                <button
                    onClick={() => onZoomChange(zoom - 0.2)}
                    disabled={zoom <= 0.5}
                    className="flex size-11 items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-washi-deep hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    aria-label="Zoom out"
                >
                    <MagnifyingGlassMinus className="w-4 h-4" weight="duotone" />
                </button>
                <span className="w-12 text-center font-mono text-sm text-gray-700">{Math.round(zoom * 100)}%</span>
                <button
                    onClick={() => onZoomChange(zoom + 0.2)}
                    disabled={zoom >= 3}
                    className="flex size-11 items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-washi-deep hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    aria-label="Zoom in"
                >
                    <MagnifyingGlassPlus className="w-4 h-4" weight="duotone" />
                </button>
            </div>

            {/* Right: Gesture toggle & reset */}
            <div className="flex items-center gap-2">
                <button
                    onClick={onToggleGesture}
                    aria-pressed={isGestureActive}
                    className={`
                        flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors
                        ${
                            isGestureActive
                                ? 'bg-solid text-white hover:bg-solid-hover'
                                : 'bg-washi-deep text-gray-700 hover:text-ink'
                        }
                    `}
                    aria-label={
                        isGestureLoading
                            ? 'Cancel loading gesture control'
                            : isGestureActive
                              ? 'Disable gesture control'
                              : 'Enable gesture control'
                    }
                >
                    {isGestureLoading ? (
                        <CircleNotch className="w-4 h-4 animate-spin" weight="duotone" />
                    ) : (
                        <Hand className="w-4 h-4" />
                    )}
                    <span className="hidden sm:inline">
                        {isGestureLoading ? 'Cancel loading' : isGestureActive ? 'Gesture on' : 'Gesture'}
                    </span>
                </button>

                <button
                    onClick={onToggleFullscreen}
                    className="flex size-11 items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-washi-deep hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                >
                    {isFullscreen ? (
                        <ArrowsIn className="w-4 h-4" weight="duotone" />
                    ) : (
                        <ArrowsOut className="w-4 h-4" weight="duotone" />
                    )}
                </button>

                <button
                    onClick={onReset}
                    className="flex size-11 items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-washi-deep hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    aria-label="Close this PDF"
                    title="Close this PDF"
                >
                    <ArrowCounterClockwise className="w-4 h-4" weight="duotone" />
                </button>
            </div>
        </div>
    );
}
