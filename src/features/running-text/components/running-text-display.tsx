'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowsOut, ArrowsIn, Pause, Play, Warning } from '@phosphor-icons/react/dist/ssr';
import { keepFocusOnClick, useShortcuts } from '@/features/timer/lib/shortcuts';
import { useFullscreen } from '@/features/timer/lib/use-fullscreen';
import { useWakeLock } from '@/features/timer/lib/use-wake-lock';
import { cn } from '@/lib/utils';
import type { useRunningText } from '../hooks/use-running-text';
import type { RunningTextConfig } from '../types';
import { BLINK_SECONDS, clampFlashInterval, isBackgroundFlashing, marqueeX, travelPx } from '../lib/motion';

interface RunningTextDisplayProps {
    config: RunningTextConfig;
    playback: ReturnType<typeof useRunningText>['playback'];
}

const FONT_FAMILIES: Record<RunningTextConfig['fontFamily'], string> = {
    sans: 'Arial, Helvetica, sans-serif',
    mono: "'Courier New', Courier, monospace",
    serif: 'Georgia, "Times New Roman", serif',
    impact: 'Impact, "Arial Narrow", sans-serif',
};

const REPETITIONS = 3;
const MAX_FRAME_MS = 100;
const BUTTON_CLASS = 'p-2 rounded-lg bg-black/40 text-white hover:bg-black/60 transition-colors';

export function RunningTextDisplay({ config, playback }: RunningTextDisplayProps) {
    const { isPlaying, isFlashing, needsFlashConsent, togglePlay, allowFlashing } = playback;
    const containerRef = useRef<HTMLDivElement>(null);
    const textRef = useRef<HTMLDivElement>(null);
    const travelRef = useRef(0);
    const [phase, setPhase] = useState(false);
    const { isFullscreen, isPseudo, toggle: toggleFullscreen } = useFullscreen(containerRef);

    useWakeLock(isFullscreen);
    useShortcuts({ ' ': togglePlay, f: toggleFullscreen });

    const isSplit = config.backgroundMode === 'split';
    const isStatic = config.speed === 0;
    const flashesBackground = isFlashing && isBackgroundFlashing(config);
    const flashInterval = clampFlashInterval(isSplit ? config.splitSwapSpeed : config.strobeSpeed);
    const alternate = flashesBackground && phase;
    // Blinking pauses while the background flashes: together they would pass the flash limit.
    const blinks = isFlashing && !flashesBackground && config.blinkMode !== 'off';

    useEffect(() => {
        if (!flashesBackground) return;
        const interval = setInterval(() => setPhase((previous) => !previous), flashInterval);
        return () => clearInterval(interval);
    }, [flashesBackground, flashInterval]);

    // Position follows elapsed time: wall-clock time when synced, so devices agree.
    useEffect(() => {
        const container = containerRef.current;
        const text = textRef.current;
        if (!container || !text) return;
        if (config.speed === 0) {
            travelRef.current = 0;
            text.style.transform = '';
            return;
        }
        if (!isPlaying) return;

        let lastFrame: number | null = null;
        let frame = 0;
        const animate = (timestamp: number) => {
            if (config.isSynced) {
                const elapsed = Date.now() - (config.syncStartTime ?? 0) - config.syncOffset;
                travelRef.current = travelPx(config.speed, elapsed);
            } else {
                const delta = Math.min(timestamp - (lastFrame ?? timestamp), MAX_FRAME_MS);
                travelRef.current += travelPx(config.speed, delta);
            }
            lastFrame = timestamp;
            const x = marqueeX(travelRef.current, container.clientWidth, text.offsetWidth, config.direction);
            text.style.transform = `translate3d(${x}px, 0, 0)`;
            frame = requestAnimationFrame(animate);
        };
        frame = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frame);
    }, [isPlaying, config.speed, config.direction, config.isSynced, config.syncStartTime, config.syncOffset]);

    return (
        <div
            ref={containerRef}
            onMouseDown={keepFocusOnClick}
            className={cn(
                'overflow-hidden flex items-center select-none w-full',
                isPseudo ? 'fixed inset-0 z-[100]' : 'relative',
                isFullscreen ? 'h-full' : 'min-h-[220px]',
            )}
            style={{
                backgroundColor: isSplit
                    ? undefined
                    : flashesBackground
                      ? alternate
                          ? config.strobeColor2
                          : config.strobeColor1
                      : config.backgroundColor,
            }}
        >
            <style>{`@keyframes running-text-blink { 50% { opacity: 0; } }`}</style>

            {isSplit && (
                <div className="absolute inset-0 flex">
                    <div
                        className="flex-1"
                        style={{ backgroundColor: alternate ? config.splitColorRight : config.splitColorLeft }}
                    />
                    <div
                        className="flex-1"
                        style={{ backgroundColor: alternate ? config.splitColorLeft : config.splitColorRight }}
                    />
                </div>
            )}

            <div
                ref={textRef}
                className={cn(
                    'relative z-10',
                    isStatic ? 'w-full px-4' : 'shrink-0 flex items-center pl-16 will-change-transform',
                )}
                style={{
                    fontSize: `${config.fontSize}px`,
                    fontWeight: config.fontWeight,
                    fontFamily: FONT_FAMILIES[config.fontFamily],
                    color: config.textColor,
                    textAlign: config.textAlign,
                    animation:
                        blinks && config.blinkMode !== 'off'
                            ? `running-text-blink ${BLINK_SECONDS[config.blinkMode]}s step-end infinite`
                            : undefined,
                }}
            >
                {isStatic ? (
                    <div className="whitespace-pre-wrap break-words">{config.text}</div>
                ) : (
                    Array.from({ length: REPETITIONS }, (_, i) => (
                        <div key={i} className="flex items-center whitespace-pre">
                            <div>{config.text}</div>
                            {i < REPETITIONS - 1 && <div>{config.separator}</div>}
                        </div>
                    ))
                )}
            </div>

            {needsFlashConsent && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-max max-w-[calc(100%-1.5rem)]">
                    <button
                        type="button"
                        onClick={allowFlashing}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-black/80 text-white text-sm font-medium"
                    >
                        <Warning className="w-4 h-4 shrink-0 text-amber-300" weight="duotone" />
                        This sign flashes. Start flashing
                    </button>
                </div>
            )}

            <div className="absolute top-3 right-3 z-20 flex gap-2">
                <button
                    type="button"
                    onClick={togglePlay}
                    className={BUTTON_CLASS}
                    title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                    {isPlaying ? (
                        <Pause className="w-5 h-5" weight="duotone" />
                    ) : (
                        <Play className="w-5 h-5" weight="duotone" />
                    )}
                </button>
                <button
                    type="button"
                    onClick={toggleFullscreen}
                    className={BUTTON_CLASS}
                    title={isFullscreen ? 'Exit fullscreen (F)' : 'Enter fullscreen (F)'}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                >
                    {isFullscreen ? (
                        <ArrowsIn className="w-5 h-5" weight="duotone" />
                    ) : (
                        <ArrowsOut className="w-5 h-5" weight="duotone" />
                    )}
                </button>
            </div>
        </div>
    );
}
