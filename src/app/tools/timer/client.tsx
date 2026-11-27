'use client';


import { useRef } from 'react';
import {
    useTimer,
    TimerDisplay,
    TimerControls,
    TimerSettings,
    TimerPresets
} from '@/features/timer';
import { formatClock, secondsLeft } from '@/features/timer/lib/countdown';
import { useShortcuts } from '@/features/timer/lib/shortcuts';
import { useDocumentTitle } from '@/features/timer/lib/use-document-title';
import { useFullscreen } from '@/features/timer/lib/use-fullscreen';
import { useWakeLock } from '@/features/timer/lib/use-wake-lock';
import { ArrowsIn, ArrowsOut, Bell, BellSlash, Info } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';

export function TimerClient() {
    const {
        config,
        status,
        remainingMs,
        totalMs,
        start,
        pause,
        reset,
        updateConfig
    } = useTimer();

    const displayRef = useRef<HTMLDivElement>(null);
    const { isFullscreen, isPseudo, toggle: toggleFullscreen } = useFullscreen(displayRef);
    const isRunning = status === 'running';
    const canPause = config.mode === 'countdown';
    const canStart = status === 'paused' || (status !== 'done' && totalMs > 0);

    useWakeLock(isRunning);
    useDocumentTitle(
        status === 'idle' ? null : `${formatClock(secondsLeft(remainingMs))} - ${config.label || 'Timer'}`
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Gear & Presets */}
            <div className="lg:col-span-4 space-y-6">
                <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-semibold flex items-center gap-2">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-600 text-sm">1</span>
                            Configure
                        </h2>
                        <button
                            type="button"
                            aria-pressed={config.soundEnabled}
                            aria-label="Alarm sound"
                            onClick={() => updateConfig({ soundEnabled: !config.soundEnabled })}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-400 hover:text-primary-600"
                            title={config.soundEnabled ? "Disable Alarm" : "Enable Alarm"}
                        >
                            {config.soundEnabled ? <Bell className="w-5 h-5"  weight="duotone"/> : <BellSlash className="w-5 h-5"  weight="duotone"/>}
                        </button>
                    </div>

                    <TimerSettings config={config} onChange={updateConfig} />
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                    <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-600 text-sm">2</span>
                        Quick Presets
                    </h2>
                    <TimerPresets
                        onSelect={(seconds) => updateConfig({ duration: seconds, mode: 'countdown' })}
                        currentDuration={config.mode === 'countdown' ? config.duration : 0}
                    />
                </div>

                <div className="p-4 bg-primary-50 rounded-xl border border-primary-100">
                    <div className="flex gap-3">
                        <Info className="w-5 h-5 text-primary-500 shrink-0"  weight="duotone"/>
                        <p className="text-sm text-primary-700 leading-relaxed">
                            <strong>Tip:</strong> Use &quot;By Target Time&quot; to count down to a date and time.
                            A running timer survives a reload. Keep this tab open to hear the alarm.
                        </p>
                    </div>
                </div>
            </div>

            {/* Right Column: Main Timer Display */}
            <div className="lg:col-span-8">
                <div
                    ref={displayRef}
                    className={cn(
                        "bg-white p-8 overflow-hidden",
                        isFullscreen
                            ? "flex flex-col justify-center overflow-y-auto"
                            : "relative rounded-3xl border border-gray-200 shadow-xl",
                        isPseudo && "fixed inset-0 z-[100]"
                    )}
                >
                    {/* Subtle Background Pattern */}
                    {!isFullscreen && (
                        <div className="absolute top-0 right-0 p-8 opacity-5" aria-hidden="true">
                            <span className="text-9xl font-bold font-mono">
                                {config.mode === 'countdown' ? 'COUNT' : 'TARGET'}
                            </span>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="absolute top-4 right-4 z-20 p-3 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-gray-100 transition-colors"
                        title={isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}
                        aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                    >
                        {isFullscreen
                            ? <ArrowsIn className="w-5 h-5" weight="duotone" />
                            : <ArrowsOut className="w-5 h-5" weight="duotone" />}
                    </button>

                    <div className="relative z-10">
                        {config.label && (
                            <div className="text-center mb-4">
                                <span className="px-4 py-1.5 bg-gray-100 text-gray-600 rounded-full text-sm font-semibold tracking-wide uppercase">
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
                            <p className="hidden md:block mt-6 text-center text-xs text-gray-400">
                                Space: start or pause · R: reset · F: fullscreen
                            </p>
                        )}
                    </div>
                </div>

                {/* Motivation Quote / Info */}
                <div className="mt-8 text-center text-gray-500 max-w-lg mx-auto">
                    <p className="italic">&quot;Time is what we want most, but what we use worst.&quot;</p>
                    <p className="text-xs mt-2 uppercase font-medium tracking-widest">| William Penn</p>
                </div>
            </div>
        </div>
    );
}
