'use client';

import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { playChime, unlockAudio, useAudioUnlock } from '../lib/alarm';
import { pauseTimer, remainingMs, startTimer, tickTimer, plannedMs } from '../lib/countdown';
import { DEFAULT_TIMER, timerStore } from '../lib/storage';
import { useStoredValue } from '../lib/stored-value';
import { useTicker } from '../lib/use-ticker';
import type { TimerConfig } from '../types';

export function useTimer() {
    const data = useStoredValue(timerStore);
    const [now, setNow] = useState(() => Date.now());
    const { config, session } = data;
    const isRunning = session.status === 'running';
    // A target-time countdown also moves while idle, so the preview stays current.
    const isLive = isRunning || (config.mode === 'deadline' && session.status === 'idle');

    useAudioUnlock();

    useTicker(isLive, (time) => {
        setNow(time);
        const before = timerStore.read();
        timerStore.write((previous) => tickTimer(previous, time));
        const after = timerStore.read();
        if (after === before || after.session.status !== 'done') return;
        if (after.config.soundEnabled) playChime();
        toast.success(after.config.label ? `Time's up: ${after.config.label}` : "Time's up!");
    });

    const start = useCallback(() => {
        unlockAudio();
        const time = Date.now();
        setNow(time);
        timerStore.write((previous) => startTimer(previous, time));
    }, []);

    const pause = useCallback(() => {
        const time = Date.now();
        setNow(time);
        timerStore.write((previous) => pauseTimer(previous, time));
    }, []);

    const reset = useCallback(() => {
        setNow(Date.now());
        timerStore.write((previous) => ({ ...previous, session: DEFAULT_TIMER.session }));
    }, []);

    const updateConfig = useCallback((changes: Partial<TimerConfig>) => {
        setNow(Date.now());
        timerStore.write((previous) => {
            const next = { ...previous.config, ...changes };
            const restarts =
                next.mode !== previous.config.mode ||
                next.duration !== previous.config.duration ||
                next.deadline !== previous.config.deadline;
            return { config: next, session: restarts ? DEFAULT_TIMER.session : previous.session };
        });
    }, []);

    return {
        config,
        status: session.status,
        remainingMs: remainingMs(data, now),
        totalMs: session.status === 'idle' ? plannedMs(config, now) : session.totalMs,
        start,
        pause,
        reset,
        updateConfig,
    };
}
