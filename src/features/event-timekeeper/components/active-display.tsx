'use client';

import { cn } from '@/lib/utils';
import { ScheduleEvent } from '../types';
import { useState, useEffect } from 'react';
import { formatClock } from '@/features/timer/lib/countdown';
import { keepFocusOnClick } from '@/features/timer/lib/shortcuts';

interface ActiveDisplayProps {
    activeEvent: ScheduleEvent | null;
    nextEvent: ScheduleEvent | null;
    remainingSeconds: number;
    isRunning: boolean;
    isPaused: boolean;
    isFinished: boolean;
    warningThreshold: number;
    criticalThreshold: number;
    onStart: () => void;
    onPause: () => void;
    onResume: () => void;
    onStop: () => void;
    onNext: () => void;
    onPrevious: () => void;
}

function getTimerColor(remainingSeconds: number, warningMin: number, criticalMin: number): string {
    if (remainingSeconds <= criticalMin * 60) return 'bg-error-50 text-error-600';
    if (remainingSeconds <= warningMin * 60) return 'bg-[#ffe08a] text-[#0a1a2a]';
    return 'text-ink';
}

function useWallClock(): string {
    const [time, setTime] = useState('--:--:--');

    useEffect(() => {
        const update = () => {
            const now = new Date();
            setTime(
                `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`,
            );
        };
        update();
        const interval = setInterval(update, 1000);
        return () => clearInterval(interval);
    }, []);

    return time;
}

export function ActiveDisplay({
    activeEvent,
    nextEvent,
    remainingSeconds,
    isRunning,
    isPaused,
    isFinished,
    warningThreshold,
    criticalThreshold,
    onStart,
    onPause,
    onResume,
    onStop,
    onNext,
    onPrevious,
}: ActiveDisplayProps) {
    const wallClock = useWallClock();
    const isOvertime = activeEvent ? activeEvent.elapsedSeconds > activeEvent.durationMinutes * 60 : false;
    const overtimeSeconds = activeEvent ? activeEvent.elapsedSeconds - activeEvent.durationMinutes * 60 : 0;

    const delayMin = activeEvent?.delayMinutes ?? 0;

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b-4 border-double border-gray-300 pb-2">
                <p className="text-xl font-semibold text-ink">
                    {activeEvent ? 'Now on stage' : isFinished ? 'Schedule complete' : 'No event in progress'}
                </p>
                <p className="text-gray-600">
                    Time now <span className="font-mono text-xl text-ink">{wallClock}</span>
                </p>
            </div>

            {activeEvent && (
                <div>
                    <h2 className="text-3xl font-semibold text-balance text-ink">{activeEvent.title}</h2>
                    {activeEvent.presenter && activeEvent.presenter !== '-' && (
                        <p className="text-xl text-gray-600">{activeEvent.presenter}</p>
                    )}
                    {activeEvent.notes && (
                        <p className="mt-2 max-w-prose whitespace-pre-line text-ink">{activeEvent.notes}</p>
                    )}
                    <p className="mt-2 text-gray-600">
                        {activeEvent.durationMinutes} min, {activeEvent.actualStartTime} to {activeEvent.actualEndTime}
                        {delayMin !== 0 && ` (planned ${activeEvent.startTime} to ${activeEvent.endTime})`}
                    </p>
                </div>
            )}
            {isRunning && delayMin !== 0 && (
                <p className={cn('text-lg font-semibold', delayMin > 0 ? 'text-error-600' : 'text-success-700')}>
                    {delayMin > 0 ? `+${delayMin}m late` : `${delayMin}m ahead`}
                </p>
            )}

            <div>
                {isOvertime && <p className="text-xl font-semibold text-error-600">Overtime</p>}
                <div
                    role="timer"
                    className={cn(
                        'theme-fixed inline-block px-3 font-mono text-[clamp(4rem,16vw,9rem)] leading-tight font-semibold tracking-tight tabular-nums',
                        isOvertime
                            ? 'bg-error-50 text-error-600 motion-safe:animate-pulse'
                            : activeEvent
                              ? getTimerColor(remainingSeconds, warningThreshold, criticalThreshold)
                              : 'text-[#5b6472]',
                        !activeEvent && 'bg-[#fffdf6]',
                        activeEvent && remainingSeconds > warningThreshold * 60 && !isOvertime && 'bg-[#fffdf6]',
                    )}
                >
                    {isOvertime ? `+${formatClock(overtimeSeconds)}` : formatClock(remainingSeconds)}
                </div>
                {isPaused && <p className="text-xl font-semibold text-ink">Paused</p>}
            </div>

            <div onMouseDown={keepFocusOnClick} className="flex flex-wrap items-center gap-3">
                {!isRunning ? (
                    <button type="button" onClick={onStart} className="btn-primary min-w-36">
                        {isFinished ? 'Restart' : 'Start'}
                    </button>
                ) : (
                    <>
                        <button type="button" onClick={isPaused ? onResume : onPause} className="btn-primary min-w-36">
                            {isPaused ? 'Resume' : 'Pause'}
                        </button>
                        <button
                            type="button"
                            onClick={onPrevious}
                            title="Previous session (P)"
                            className="btn-secondary"
                        >
                            Previous session
                        </button>
                        <button type="button" onClick={onNext} title="Next session (N)" className="btn-secondary">
                            Next session
                        </button>
                        <button type="button" onClick={onStop} className="link-action">
                            Stop and reset the schedule
                        </button>
                    </>
                )}
            </div>

            {nextEvent && isRunning && (
                <p className="text-lg text-ink">
                    Next: <strong>{nextEvent.title}</strong>
                    {nextEvent.presenter && nextEvent.presenter !== '-' && `, ${nextEvent.presenter}`} (
                    {nextEvent.durationMinutes}m)
                </p>
            )}
        </div>
    );
}
