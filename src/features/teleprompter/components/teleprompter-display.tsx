'use client';

import {
    Play,
    Pause,
    ArrowCounterClockwise,
    ArrowLeft,
    ArrowsOut,
    ArrowsIn,
    Plus,
    Minus,
    CaretRight,
    CaretLeft,
    Clock,
} from '@phosphor-icons/react/dist/ssr';
import { useCallback, useEffect, useRef, useMemo } from 'react';
import { keepFocusOnClick, useShortcuts } from '@/features/timer/lib/shortcuts';
import { useFullscreen } from '@/features/timer/lib/use-fullscreen';
import { TeleprompterConfig, TeleprompterState } from '../types';
import { FONT_FAMILIES, formatDuration, pxPerSecond } from '../lib/teleprompter-utils';

interface TeleprompterDisplayProps {
    config: TeleprompterConfig;
    state: TeleprompterState;
    scrollRef: React.RefObject<HTMLDivElement | null>;
    onTogglePlay: () => void;
    onReset: () => void;
    onBack: () => void;
    onUserScroll: () => void;
    onFontSizeChange: (delta: number) => void;
    onSpeedChange: (delta: number) => void;
}

export function TeleprompterDisplay({
    config,
    state,
    scrollRef,
    onTogglePlay,
    onReset,
    onBack,
    onUserScroll,
    onFontSizeChange,
    onSpeedChange,
}: TeleprompterDisplayProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const progressBarRef = useRef<HTMLDivElement>(null);
    const timeLeftRef = useRef<HTMLSpanElement>(null);
    const fullscreen = useFullscreen(containerRef);

    // Written straight to the DOM: this runs on every scrolled frame.
    const updateReadout = useCallback(() => {
        const el = scrollRef.current;
        if (!el || !progressBarRef.current || !timeLeftRef.current) return;
        const max = Math.max(0, el.scrollHeight - el.clientHeight);
        const progress = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0;
        progressBarRef.current.style.width = `${progress * 100}%`;
        timeLeftRef.current.textContent = `${formatDuration((max - el.scrollTop) / pxPerSecond(config.scrollSpeed))} left`;
    }, [scrollRef, config.scrollSpeed]);

    useEffect(() => {
        updateReadout();
        window.addEventListener('resize', updateReadout);
        return () => window.removeEventListener('resize', updateReadout);
    }, [updateReadout, config.fontSize, config.lineSpacing, config.script, fullscreen.isFullscreen]);

    useShortcuts({
        ' ': onTogglePlay,
        arrowup: () => onSpeedChange(1),
        arrowdown: () => onSpeedChange(-1),
        '=': () => onFontSizeChange(4),
        '+': () => onFontSizeChange(4),
        '-': () => onFontSizeChange(-4),
        _: () => onFontSizeChange(-4),
        r: onReset,
        f: fullscreen.toggle,
    });

    // Format the script into individually wrapped words for highlighting
    const contentNodes = useMemo(() => {
        const tokens = config.script.split(/(\s+)/);
        return tokens.map((token, index) => {
            if (/^\s+$/.test(token)) {
                return <span key={index}>{token}</span>;
            }
            return (
                <span key={index} className="tele-word">
                    {token}
                </span>
            );
        });
    }, [config.script]);

    // Intersection Observer for highlighting words as they pass the center
    useEffect(() => {
        if (!scrollRef.current) return;
        const observer = new IntersectionObserver(
            (entries) => {
                // Text shadow only: changing size or display would reflow the script mid-scroll.
                entries.forEach((entry) => {
                    if (entry.target instanceof HTMLElement) {
                        entry.target.style.textShadow = entry.isIntersecting
                            ? '0 0 1px currentColor, 0 0 2px currentColor'
                            : '';
                    }
                });
            },
            {
                root: scrollRef.current,
                // Narrow band in the middle of the screen (20% height)
                rootMargin: '-40% 0px -40% 0px',
            },
        );

        const spans = scrollRef.current.querySelectorAll('.tele-word');
        spans.forEach((span) => observer.observe(span));

        return () => observer.disconnect();
    }, [contentNodes, scrollRef]);

    const textStyle: React.CSSProperties = {
        fontSize: `${config.fontSize}px`,
        fontWeight: config.fontWeight,
        fontFamily: FONT_FAMILIES[config.fontFamily],
        color: config.textColor,
        lineHeight: config.lineSpacing,
        transform: config.mirror ? 'scaleX(-1)' : undefined,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        overflowWrap: 'break-word',
        maxWidth: '100%',
    };

    return (
        <div
            ref={containerRef}
            onMouseDown={keepFocusOnClick}
            className="fixed inset-0 z-[100] flex flex-col"
            style={{ backgroundColor: config.backgroundColor }}
        >
            {/* Top controls bar */}
            <div
                className="flex items-start justify-between gap-2 px-4 py-3 z-10 flex-shrink-0"
                style={{ backgroundColor: `${config.backgroundColor}dd` }}
            >
                <button
                    onClick={onBack}
                    className="flex min-h-11 min-w-11 items-center justify-center gap-2 px-3 rounded-full text-sm font-semibold transition-opacity hover:opacity-80"
                    style={{ color: config.textColor, border: `1.5px solid ${config.textColor}44` }}
                >
                    <ArrowLeft className="w-4 h-4" weight="duotone" />
                    <span className="hidden sm:inline">Setup</span>
                </button>

                <div className="flex flex-wrap items-center justify-end gap-2">
                    {/* Scroll time left */}
                    <div
                        className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl"
                        style={{ border: `1.5px solid ${config.textColor}22`, color: `${config.textColor}88` }}
                    >
                        <Clock className="w-3.5 h-3.5" weight="duotone" />
                        <span ref={timeLeftRef} className="text-xs font-mono" />
                    </div>

                    {/* Font size controls */}
                    <div
                        className="flex items-center rounded-full"
                        style={{ border: `1.5px solid ${config.textColor}33` }}
                    >
                        <button
                            onClick={() => onFontSizeChange(-4)}
                            className="flex size-11 items-center justify-center rounded-full hover:opacity-70 transition-opacity"
                            style={{ color: config.textColor }}
                            title="Decrease font size (–)"
                            aria-label="Decrease font size"
                        >
                            <Minus className="w-3.5 h-3.5" weight="duotone" />
                        </button>
                        <span
                            className="text-xs font-mono w-10 text-center font-semibold"
                            style={{ color: config.textColor }}
                        >
                            {config.fontSize}px
                        </span>
                        <button
                            onClick={() => onFontSizeChange(4)}
                            className="flex size-11 items-center justify-center rounded-full hover:opacity-70 transition-opacity"
                            style={{ color: config.textColor }}
                            title="Increase font size (+)"
                            aria-label="Increase font size"
                        >
                            <Plus className="w-3.5 h-3.5" weight="duotone" />
                        </button>
                    </div>

                    {/* Speed controls */}
                    <div
                        className="flex items-center rounded-full"
                        style={{ border: `1.5px solid ${config.textColor}33` }}
                    >
                        <button
                            onClick={() => onSpeedChange(-1)}
                            className="flex size-11 items-center justify-center rounded-full hover:opacity-70 transition-opacity"
                            style={{ color: config.textColor }}
                            title="Slow down (↓)"
                            aria-label="Slow down"
                        >
                            <Minus className="w-3.5 h-3.5" weight="duotone" />
                        </button>
                        <span className="text-xs w-6 text-center font-semibold" style={{ color: config.textColor }}>
                            {config.scrollSpeed}
                        </span>
                        <button
                            onClick={() => onSpeedChange(1)}
                            className="flex size-11 items-center justify-center rounded-full hover:opacity-70 transition-opacity"
                            style={{ color: config.textColor }}
                            title="Speed up (↑)"
                            aria-label="Speed up"
                        >
                            <Plus className="w-3.5 h-3.5" weight="duotone" />
                        </button>
                    </div>

                    {/* Reset */}
                    <button
                        onClick={onReset}
                        className="flex size-11 items-center justify-center rounded-full hover:opacity-70 transition-opacity"
                        style={{ color: config.textColor, border: `1.5px solid ${config.textColor}33` }}
                        title="Restart (R)"
                        aria-label="Restart"
                    >
                        <ArrowCounterClockwise className="w-4 h-4" weight="duotone" />
                    </button>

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
                                <ArrowsIn className="w-4 h-4" weight="duotone" />
                            ) : (
                                <ArrowsOut className="w-4 h-4" weight="duotone" />
                            )}
                        </button>
                    )}
                </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-1 z-10 flex-shrink-0" style={{ backgroundColor: `${config.textColor}22` }}>
                <div
                    ref={progressBarRef}
                    className="h-full transition-none"
                    style={{ backgroundColor: config.textColor, width: '0%' }}
                />
            </div>

            {/* Mirror warning */}
            {config.mirror && (
                <div
                    className="px-4 text-center text-xs py-1.5 flex-shrink-0 font-semibold"
                    style={{ backgroundColor: `${config.textColor}18`, color: `${config.textColor}cc` }}
                >
                    Mirror mode: read through a mirror or beam splitter
                </div>
            )}

            {/* Countdown Overlay */}
            {state.countdown !== null && (
                <div className="absolute inset-x-0 inset-y-0 z-50 flex items-center justify-center pointer-events-none mt-20">
                    <div
                        className="rounded-3xl border-2 px-8 py-4 text-9xl font-semibold tabular-nums"
                        style={{
                            color: config.textColor,
                            backgroundColor: config.backgroundColor,
                            borderColor: `${config.textColor}44`,
                        }}
                    >
                        {state.countdown}
                    </div>
                </div>
            )}

            {/* Scrollable text area */}
            <div
                ref={scrollRef}
                onScroll={updateReadout}
                onWheel={onUserScroll}
                onTouchMove={onUserScroll}
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain overflow-x-hidden px-8 md:px-16 lg:px-32"
                style={{ scrollBehavior: 'auto' }}
            >
                {/* Top spacer so text starts at bottom */}
                <div className="h-[60vh]" />
                <p style={textStyle}>{contentNodes}</p>
                {/* Bottom spacer */}
                <div className="h-[80vh]" />
            </div>

            {/* Eye-line indicator (side markers) */}
            <div
                className="absolute left-0 top-1/2 -translate-y-1/2 flex items-center pointer-events-none"
                style={{ color: `${config.textColor}99` }}
            >
                <CaretRight className="w-8 h-8 -ml-1 flex-shrink-0" weight="duotone" />
            </div>
            <div
                className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center pointer-events-none"
                style={{ color: `${config.textColor}99` }}
            >
                <CaretLeft className="w-8 h-8 -mr-1 flex-shrink-0" weight="duotone" />
            </div>

            {/* Center line indicator */}
            <div
                className="absolute left-0 right-0 pointer-events-none"
                style={{
                    top: '50%',
                    height: '2px',
                    background: `${config.textColor}22`,
                }}
            />

            {/* Play/Pause button — fixed center bottom */}
            <div className="flex flex-col items-center pb-6 pt-3 flex-shrink-0 gap-2">
                <button
                    onClick={onTogglePlay}
                    className="flex min-h-14 items-center gap-3 rounded-full px-8 text-lg font-semibold transition-opacity hover:opacity-85"
                    style={{
                        backgroundColor: config.textColor,
                        color: config.backgroundColor,
                    }}
                >
                    {state.isPlaying || state.countdown !== null ? (
                        <>
                            <Pause className="w-6 h-6" weight="duotone" />
                            Pause
                        </>
                    ) : (
                        <>
                            <Play className="w-6 h-6" weight="duotone" />
                            Start
                        </>
                    )}
                </button>
                {/* Keyboard shortcut hint */}
                {!fullscreen.isFullscreen && (
                    <p className="hidden md:block text-xs" style={{ color: `${config.textColor}44` }}>
                        Space: play/pause · ↑↓: speed · +−: font · R: restart · F: fullscreen
                    </p>
                )}
            </div>
        </div>
    );
}
