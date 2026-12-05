'use client';

import { cn } from '@/lib/utils';
import { ScheduleEvent } from '../types';
import { ArrowsIn, ArrowsOut, X, SkipForward, Pause, Play } from '@phosphor-icons/react/dist/ssr';
import { useState, useEffect, useRef } from 'react';
import { formatClock } from '@/features/timer/lib/countdown';
import { keepFocusOnClick } from '@/features/timer/lib/shortcuts';
import { useFullscreen } from '@/features/timer/lib/use-fullscreen';

interface FocusModeProps {
    activeEvent: ScheduleEvent | null;
    nextEvent: ScheduleEvent | null;
    remainingSeconds: number;
    isPaused: boolean;
    isFinished: boolean;
    warningThreshold: number;
    criticalThreshold: number;
    onToggleFocus: () => void;
    onPause: () => void;
    onResume: () => void;
    onNext: () => void;
}

export function FocusMode({
    activeEvent,
    nextEvent,
    remainingSeconds,
    isPaused,
    isFinished,
    warningThreshold,
    criticalThreshold,
    onToggleFocus,
    onPause,
    onResume,
    onNext,
}: FocusModeProps) {
    const isOvertime = activeEvent ? activeEvent.elapsedSeconds > activeEvent.durationMinutes * 60 : false;
    const overtimeSeconds = activeEvent ? activeEvent.elapsedSeconds - activeEvent.durationMinutes * 60 : 0;

    const [wallClock, setWallClock] = useState('');
    const overlayRef = useRef<HTMLDivElement>(null);
    const fullscreen = useFullscreen(overlayRef);
    const clock = activeEvent ? (isOvertime ? `+${formatClock(overtimeSeconds)}` : formatClock(remainingSeconds)) : '';

    useEffect(() => {
        const update = () => {
            const now = new Date();
            setWallClock(
                `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`,
            );
        };
        update();
        const interval = setInterval(update, 1000);
        return () => clearInterval(interval);
    }, []);

    const getColor = (): string => {
        if (isOvertime || remainingSeconds <= 0) return 'text-error-600';
        if (remainingSeconds <= criticalThreshold * 60) return 'text-error-600';
        if (remainingSeconds <= warningThreshold * 60) return 'text-amber-400';
        return 'text-success-600';
    };

    return (
        <div
            ref={overlayRef}
            onMouseDown={keepFocusOnClick}
            className="fixed inset-0 z-[100] overflow-y-auto theme-fixed bg-ink flex flex-col items-center justify-center select-none px-4 py-24"
        >
            {/* Wall Clock Top Left */}
            <div className="absolute top-6 left-6 text-gray-600 font-mono text-xl">{wallClock}</div>

            <div className="absolute top-6 right-6 flex gap-1">
                {fullscreen.isSupported && (
                    <button
                        type="button"
                        onClick={fullscreen.toggle}
                        className="p-3 text-gray-500 hover:text-white rounded-full hover:bg-white/10 transition-colors"
                        title="Fullscreen"
                        aria-label={fullscreen.isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                    >
                        {fullscreen.isFullscreen ? (
                            <ArrowsIn className="w-6 h-6" weight="duotone" />
                        ) : (
                            <ArrowsOut className="w-6 h-6" weight="duotone" />
                        )}
                    </button>
                )}
                <button
                    type="button"
                    onClick={onToggleFocus}
                    className="p-3 text-gray-500 hover:text-white rounded-full hover:bg-white/10 transition-colors"
                    title="Exit focus mode (Esc)"
                    aria-label="Exit focus mode"
                >
                    <X className="w-6 h-6" weight="duotone" />
                </button>
            </div>

            {/* Delay Info (Subtle) */}
            {activeEvent && activeEvent.delayMinutes !== 0 && (
                <div className="absolute top-20 left-6">
                    <span
                        className={cn(
                            'text-xs font-semibold',
                            activeEvent.delayMinutes > 0 ? 'text-error-600' : 'text-success-600',
                        )}
                    >
                        Schedule:{' '}
                        {activeEvent.delayMinutes > 0
                            ? `+${activeEvent.delayMinutes}m delay`
                            : `${activeEvent.delayMinutes}m ahead`}
                    </span>
                </div>
            )}

            {/* Event Title */}
            {activeEvent && (
                <div className="text-center mb-6">
                    <p className="text-sm font-medium text-gray-500 mb-2">Now</p>
                    <h2 className="text-3xl md:text-5xl font-semibold text-white mb-2">{activeEvent.title}</h2>
                    {activeEvent.presenter && activeEvent.presenter !== '-' && (
                        <p className="text-lg text-gray-400">{activeEvent.presenter}</p>
                    )}
                </div>
            )}

            {/* Giant Timer */}
            {activeEvent ? (
                <div
                    role="timer"
                    className={cn(
                        'font-mono font-semibold leading-none tracking-tight transition-colors duration-500',
                        clock.length > 6 ? 'text-[min(15vw,12rem)]' : 'text-[min(24vw,14rem)]',
                        getColor(),
                        isOvertime && 'motion-safe:animate-pulse',
                        isPaused && 'opacity-40',
                    )}
                >
                    {clock}
                </div>
            ) : (
                <p className="text-3xl md:text-5xl font-semibold text-white">
                    {isFinished ? 'Schedule complete' : 'No event in progress'}
                </p>
            )}

            {/* Minimal Controls */}
            {activeEvent && (
                <div className="mt-8 flex items-center gap-4">
                    <button
                        type="button"
                        onClick={isPaused ? onResume : onPause}
                        aria-label={isPaused ? 'Resume' : 'Pause'}
                        className="p-4 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                    >
                        {isPaused ? (
                            <Play className="w-6 h-6 fill-current" weight="duotone" />
                        ) : (
                            <Pause className="w-6 h-6 fill-current" weight="duotone" />
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={onNext}
                        aria-label="Next session"
                        className="p-4 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                    >
                        <SkipForward className="w-6 h-6" weight="duotone" />
                    </button>
                </div>
            )}

            {/* Next Up */}
            {nextEvent && (
                <div className="mt-10 text-center text-gray-500">
                    <p className="text-xs mb-1">Up next</p>
                    <p className="text-lg text-gray-400">
                        {nextEvent.title} ({nextEvent.durationMinutes}m)
                    </p>
                </div>
            )}
        </div>
    );
}
