'use client';

import { useRef } from 'react';
import { keepFocusOnClick, useShortcuts } from '@/features/timer/lib/shortcuts';
import { useFullscreen } from '@/features/timer/lib/use-fullscreen';
import { CaretLeft, CaretRight, ArrowLeft, ArrowsOut, ArrowsIn, Plus, Minus } from '@phosphor-icons/react/dist/ssr';
import { TeleprompterConfig, TeleprompterState } from '../types';
import { FONT_FAMILIES } from '../lib/teleprompter-utils';

interface ReadingDisplayProps {
    config: TeleprompterConfig;
    state: TeleprompterState;
    onNext: () => void;
    onPrev: () => void;
    onBack: () => void;
    onFontSizeChange: (delta: number) => void;
}

export function ReadingDisplay({
    config,
    state,
    onNext,
    onPrev,
    onBack,
    onFontSizeChange,
}: ReadingDisplayProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    const { segments, currentSegmentIndex } = state;
    const currentSegment = segments[currentSegmentIndex] ?? '';
    const isFirst = currentSegmentIndex === 0;
    const isLast = segments.length === 0 || currentSegmentIndex >= segments.length - 1;
    const progress = segments.length > 0 ? ((currentSegmentIndex + 1) / segments.length) * 100 : 0;

    const fullscreen = useFullscreen(containerRef);
    const dotStart = Math.max(0, Math.min(currentSegmentIndex - 4, segments.length - 10));

    // PageUp and PageDown are what presentation clickers send.
    useShortcuts({
        arrowright: onNext,
        arrowdown: onNext,
        pagedown: onNext,
        ' ': onNext,
        arrowleft: onPrev,
        arrowup: onPrev,
        pageup: onPrev,
        f: fullscreen.toggle,
    });

    // Touch/swipe support
    const touchStartX = useRef<number | null>(null);
    const touchStartY = useRef<number | null>(null);
    const onTouchStart = (e: React.TouchEvent) => {
        touchStartX.current = e.touches[0].clientX;
        touchStartY.current = e.touches[0].clientY;
    };
    const onTouchEnd = (e: React.TouchEvent) => {
        if (touchStartX.current === null || touchStartY.current === null) return;
        const deltaX = touchStartX.current - e.changedTouches[0].clientX;
        const deltaY = touchStartY.current - e.changedTouches[0].clientY;
        
        // Ensure swipe is mostly horizontal to avoid triggering during vertical scroll
        if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
            if (deltaX > 0 && !isLast) onNext();
            else if (deltaX < 0 && !isFirst) onPrev();
        }
        touchStartX.current = null;
        touchStartY.current = null;
    };

    const textStyle: React.CSSProperties = {
        fontSize: `${config.fontSize}px`,
        fontWeight: config.fontWeight,
        fontFamily: FONT_FAMILIES[config.fontFamily],
        color: config.textColor,
        lineHeight: config.lineSpacing,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        overflowWrap: 'break-word',
        textAlign: 'center',
        maxWidth: '100%',
    };

    return (
        <div
            ref={containerRef}
            onMouseDown={keepFocusOnClick}
            className="fixed inset-0 z-[100] flex flex-col select-none"
            style={{ backgroundColor: config.backgroundColor }}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
        >
            {/* Top bar */}
            <div
                className="flex items-center justify-between px-4 py-3 z-10 flex-shrink-0"
                style={{ backgroundColor: `${config.backgroundColor}ee` }}
            >
                <button
                    onClick={onBack}
                    className="flex min-h-11 min-w-11 items-center justify-center gap-2 px-3 rounded-full text-sm font-semibold transition-opacity hover:opacity-80"
                    style={{ color: config.textColor, border: `1.5px solid ${config.textColor}44` }}
                >
                    <ArrowLeft className="w-4 h-4"  weight="duotone"/>
                    <span className="hidden sm:inline">Setup</span>
                </button>

                <div className="flex items-center gap-2">
                    {/* Progress */}
                    <span
                        className="text-sm font-semibold tabular-nums"
                        style={{ color: config.textColor }}
                    >
                        {currentSegmentIndex + 1} / {segments.length}
                    </span>

                    {/* Font size */}
                    <div
                        className="flex items-center rounded-full"
                        style={{ border: `1.5px solid ${config.textColor}33` }}
                    >
                        <button
                            onClick={() => onFontSizeChange(-4)}
                            aria-label="Decrease font size"
                            className="flex size-11 items-center justify-center rounded-full hover:opacity-70 transition-opacity"
                            style={{ color: config.textColor }}
                        >
                            <Minus className="w-3.5 h-3.5"  weight="duotone"/>
                        </button>
                        <span
                            className="text-xs font-mono w-10 text-center font-semibold"
                            style={{ color: config.textColor }}
                        >
                            {config.fontSize}px
                        </span>
                        <button
                            onClick={() => onFontSizeChange(4)}
                            aria-label="Increase font size"
                            className="flex size-11 items-center justify-center rounded-full hover:opacity-70 transition-opacity"
                            style={{ color: config.textColor }}
                        >
                            <Plus className="w-3.5 h-3.5"  weight="duotone"/>
                        </button>
                    </div>

                    {/* Fullscreen */}
                    {fullscreen.isSupported && (
                        <button
                            onClick={fullscreen.toggle}
                            className="flex size-11 items-center justify-center rounded-full hover:opacity-70 transition-opacity"
                            style={{ color: config.textColor, border: `1.5px solid ${config.textColor}33` }}
                            title={fullscreen.isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}
                            aria-label={fullscreen.isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                        >
                            {fullscreen.isFullscreen ? (
                                <ArrowsIn className="w-4 h-4"  weight="duotone"/>
                            ) : (
                                <ArrowsOut className="w-4 h-4"  weight="duotone"/>
                            )}
                        </button>
                    )}
                </div>
            </div>

            {/* Progress bar */}
            <div className="h-1 flex-shrink-0" style={{ backgroundColor: `${config.textColor}22` }}>
                <div
                    className="h-full transition-[width] duration-300"
                    style={{
                        width: `${progress}%`,
                        backgroundColor: config.textColor,
                        opacity: 0.6,
                    }}
                />
            </div>

            {/* Text content */}
            <div key={currentSegmentIndex} className={`flex-1 min-h-0 flex flex-col overflow-y-auto overscroll-contain overflow-x-hidden px-8 md:px-16 lg:px-32 ${config.mirror ? '-scale-x-100' : ''}`}>
                <div className="m-auto w-full max-w-5xl py-12">
                    <p style={textStyle}>{currentSegment}</p>
                </div>
            </div>

            {/* Navigation buttons */}
            <div
                className="flex items-center justify-between px-4 pb-8 pt-4 flex-shrink-0 gap-4"
                style={{ backgroundColor: `${config.backgroundColor}ee` }}
            >
                <button
                    onClick={onPrev}
                    disabled={isFirst}
                    aria-label="Previous"
                    className="flex min-h-14 shrink-0 items-center gap-2 rounded-full px-6 text-base font-semibold transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-30"
                    style={{
                        backgroundColor: `${config.textColor}22`,
                        color: config.textColor,
                        border: `2px solid ${config.textColor}44`,
                    }}
                >
                    <CaretLeft className="w-5 h-5"  weight="duotone"/>
                    <span className="hidden sm:inline">Previous</span>
                </button>

                {/* Dot indicators (max 10 shown) */}
                <div className="flex min-w-0 max-w-[200px] items-center gap-1.5 overflow-hidden">
                    {segments.slice(dotStart, dotStart + 10).map((_, offset) => {
                        const i = dotStart + offset;
                        return (
                            <div
                                key={i}
                                className="rounded-full flex-shrink-0"
                                style={{
                                    width: i === currentSegmentIndex ? 10 : 6,
                                    height: i === currentSegmentIndex ? 10 : 6,
                                    backgroundColor: config.textColor,
                                    opacity: i === currentSegmentIndex ? 0.9 : 0.3,
                                }}
                            />
                        );
                    })}
                    {segments.length > dotStart + 10 && (
                        <span className="text-xs ml-1" style={{ color: config.textColor, opacity: 0.5 }}>
                            …
                        </span>
                    )}
                </div>

                <button
                    onClick={onNext}
                    disabled={isLast}
                    aria-label="Next"
                    className="flex min-h-14 shrink-0 items-center gap-2 rounded-full px-6 text-base font-semibold transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-30"
                    style={{
                        backgroundColor: config.textColor,
                        color: config.backgroundColor,
                    }}
                >
                    <span className="hidden sm:inline">Next</span>
                    <CaretRight className="w-5 h-5"  weight="duotone"/>
                </button>
            </div>

            {/* Keyboard hint */}
            {!fullscreen.isFullscreen && (
                <p
                    className="text-center text-xs pb-4 flex-shrink-0"
                    style={{ color: config.textColor, opacity: 0.4 }}
                >
                    Press ←→ or Space to navigate • Swipe for touch screen
                </p>
            )}
        </div>
    );
}
