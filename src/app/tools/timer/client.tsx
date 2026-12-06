'use client';

import { useRef } from 'react';
import { useTimer, TimerDisplay, TimerControls, TimerSettings, TimerPresets } from '@/features/timer';
import { formatClock, secondsLeft } from '@/features/timer/lib/countdown';
import { useShortcuts } from '@/features/timer/lib/shortcuts';
import { useDocumentTitle } from '@/features/timer/lib/use-document-title';
import { useFullscreen } from '@/features/timer/lib/use-fullscreen';
import { useWakeLock } from '@/features/timer/lib/use-wake-lock';
import { ArrowsIn, ArrowsOut, Bell, BellSlash } from '@phosphor-icons/react/dist/ssr';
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mx-auto w-full">
            {/* Left Column: Gear & Presets */}
            <div className="lg:col-span-4 space-y-6">
                <div className="panel p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-semibold flex items-center gap-2">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-washi-deep text-ink text-sm">
                                1
                            </span>
                            Configure
                        </h2>
                        <button
                            type="button"
                            aria-pressed={config.soundEnabled}
                            aria-label="Alarm sound"
                            onClick={() => updateConfig({ soundEnabled: !config.soundEnabled })}
                            className="flex h-11 w-11 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-washi-deep hover:text-ink"
                            title={config.soundEnabled ? 'Disable alarm' : 'Enable alarm'}
                        >
                            {config.soundEnabled ? (
                                <Bell className="w-5 h-5" weight="duotone" />
                            ) : (
                                <BellSlash className="w-5 h-5" weight="duotone" />
                            )}
                        </button>
                    </div>

                    <TimerSettings config={config} onChange={updateConfig} />
                </div>

                <div className="panel p-6">
                    <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-washi-deep text-ink text-sm">
                            2
                        </span>
                        Quick presets
                    </h2>
                    <TimerPresets
                        onSelect={(seconds) => updateConfig({ duration: seconds, mode: 'countdown' })}
                        currentDuration={config.mode === 'countdown' ? config.duration : 0}
                    />
                </div>

                <p className="px-1 text-sm text-gray-600">
                    Keep this tab open to hear the alarm; a running timer survives a reload
                </p>
            </div>

            {/* Right Column: Main Timer Display */}
            <div className="lg:col-span-8 lg:sticky lg:top-24 lg:self-start">
                <div
                    ref={displayRef}
                    className={cn(
                        'bg-surface p-8 overflow-hidden',
                        isFullscreen ? 'flex flex-col justify-center overflow-y-auto' : 'panel relative',
                        isPseudo && 'fixed inset-0 z-[100]',
                    )}
                >
                    <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="absolute top-4 right-4 z-20 p-3 rounded-xl text-gray-400 hover:text-primary-600 hover:bg-gray-100 transition-colors"
                        title={isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}
                        aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                    >
                        {isFullscreen ? (
                            <ArrowsIn className="w-5 h-5" weight="duotone" />
                        ) : (
                            <ArrowsOut className="w-5 h-5" weight="duotone" />
                        )}
                    </button>

                    <div className="relative z-10">
                        {config.label && (
                            <div className="text-center mb-4">
                                <span className="px-4 py-1.5 bg-gray-100 text-gray-600 rounded-full text-sm font-semibold ">
                                    {config.label}
                                </span>
                            </div>
                        )}

                        <TimerDisplay
                            remainingMs={remainingMs}
                            totalMs={totalMs}
                            status={status}
                            large={isFullscreen}
                        />

                        <TimerControls
                            status={status}
                            canStart={canStart}
                            canPause={canPause}
                            onStart={start}
                            onPause={pause}
                            onReset={reset}
                        />

                        {!isFullscreen && (
                            <p className="hidden md:block mt-6 text-center text-xs text-gray-600">
                                Space: start or pause · R: reset · F: fullscreen
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
