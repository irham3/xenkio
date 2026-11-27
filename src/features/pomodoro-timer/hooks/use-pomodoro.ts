'use client';

import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { playChime, unlockAudio, useAudioUnlock } from '@/features/timer/lib/alarm';
import { useStoredValue } from '@/features/timer/lib/stored-value';
import { useTicker } from '@/features/timer/lib/use-ticker';
import { useWakeLock } from '@/features/timer/lib/use-wake-lock';
import { TIMER_MODES } from '../constants';
import { catchUp, completedToday, fullMs, pause, remainingMs, selectMode, start } from '../lib/cycle';
import { showNotification } from '../lib/notify';
import { sessionStore, settingsStore } from '../lib/storage';
import type { TimerMode, TimerSettings } from '../types';

export const usePomodoro = () => {
    const settings = useStoredValue(settingsStore);
    const session = useStoredValue(sessionStore);
    const [now, setNow] = useState(() => Date.now());
    const isActive = session.status === 'running';

    const timeLeftMs = remainingMs(session, settings, now);
    const total = fullMs(session.mode, settings);
    const progress = total > 0 ? Math.min(100, (timeLeftMs / total) * 100) : 0;

    useAudioUnlock();
    useWakeLock(isActive);

    useTicker(isActive, (time) => {
        setNow(time);
        let finished: TimerMode[] = [];
        sessionStore.write((previous) => {
            const result = catchUp(previous, settingsStore.read(), time);
            finished = result.finished;
            return finished.length > 0 ? result.session : previous;
        });
        const last = finished.at(-1);
        if (!last) return;
        const next = TIMER_MODES[sessionStore.read().mode].label;
        const message = `${TIMER_MODES[last].label} finished. Next: ${next}.`;
        if (settingsStore.read().soundEnabled) playChime();
        if (settingsStore.read().notificationsEnabled) void showNotification('Timer complete', message);
        toast.success(message);
    });

    const switchMode = useCallback((mode: TimerMode) => {
        sessionStore.write((previous) => selectMode(previous, mode));
    }, []);

    const toggleTimer = useCallback(() => {
        unlockAudio();
        const time = Date.now();
        setNow(time);
        sessionStore.write((previous) =>
            (previous.status === 'running' ? pause : start)(previous, settingsStore.read(), time),
        );
    }, []);

    const resetTimer = useCallback(() => {
        sessionStore.write((previous) => selectMode(previous, previous.mode));
    }, []);

    const resetCount = useCallback(() => {
        sessionStore.write((previous) => ({ ...previous, completed: 0 }));
    }, []);

    const updateSettings = useCallback((changes: Partial<TimerSettings>) => {
        settingsStore.write((previous) => ({ ...previous, ...changes }));
    }, []);

    return {
        mode: session.mode,
        status: session.status,
        timeLeftMs,
        isActive,
        progress,
        completed: completedToday(session, now),
        settings,
        switchMode,
        toggleTimer,
        resetTimer,
        resetCount,
        updateSettings,
    };
};
