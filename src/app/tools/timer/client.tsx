'use client';

import { useRef } from 'react';
import { useTimer, TimerDisplay, TimerControls, TimerSettings, TimerPresets } from '@/features/timer';
import { formatClock, secondsLeft } from '@/features/timer/lib/countdown';
import { useShortcuts } from '@/features/timer/lib/shortcuts';
import { useDocumentTitle } from '@/features/timer/lib/use-document-title';
import { useFullscreen } from '@/hooks/use-fullscreen';
import { useWakeLock } from '@/features/timer/lib/use-wake-lock';
import { cn } from '@/lib/utils';

export function TimerClient() {
    const { config, status, remainingMs, totalMs, start, pause, reset, updateConfig } = useTimer();

    const displayRef = useRef<HTMLDivElement>(null);
    const { isFullscreen, isPseudo, toggle: toggleFullscreen } = useFullscreen(displayRef);
    const isRunning = status === 'running';
    const canPause = config.mode === 'countdown';
    const canStart = status === 'paused' || (status !== 'done' && totalMs > 0);

    useWakeLock(isRunning);
    useDocumentTitle(
        status === 'idle' ? null : `${formatClock(secondsLeft(remainingMs))} - ${config.label || 'Timer'}`,
    );
    useShortcuts({
        ' ': () => {
            if (isRunning) pause();
            else if (canStart) start();
        },
        r: reset,
        f: toggleFullscreen,
    });

    return (
        <div className="space-y-8">
            <div
                ref={displayRef}
                className={cn(
                    'flex flex-col gap-6 py-4',
                    isFullscreen && 'justify-center overflow-y-auto bg-surface p-8',
                    isPseudo && 'fixed inset-0 z-[100]',
                )}
            >
                {config.label && <p className="text-center text-2xl font-semibold text-ink">{config.label}</p>}

                <TimerDisplay remainingMs={remainingMs} totalMs={totalMs} status={status} large={isFullscreen} />

                <TimerControls
                    status={status}
                    canStart={canStart}
                    canPause={canPause}
                    onStart={start}
                    onPause={pause}
                    onReset={reset}
                />

                <div className="flex flex-wrap items-center justify-center gap-x-6">
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                        <input
                            type="checkbox"
                            checked={config.soundEnabled}
                            onChange={() => updateConfig({ soundEnabled: !config.soundEnabled })}
                            className="size-[1.125rem] accent-primary"
                        />
                        Alarm sound
                    </label>
                    <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="link-action"
                        title={isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}
                    >
                        {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                    </button>
                </div>
            </div>

            <div className="mx-auto max-w-3xl space-y-4">
                <TimerPresets
                    onSelect={(seconds) => updateConfig({ duration: seconds, mode: 'countdown' })}
                    currentDuration={config.mode === 'countdown' ? config.duration : 0}
                />
                <TimerSettings config={config} onChange={updateConfig} />
                <p className="text-gray-600">
                    Keep this tab open to hear the alarm; a running timer survives a reload
                    <span className="hidden md:inline">. Space: start or pause, R: reset, F: fullscreen</span>
                </p>
            </div>
        </div>
    );
}
