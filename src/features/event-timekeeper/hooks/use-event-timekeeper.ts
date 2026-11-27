'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { playChime, unlockAudio, useAudioUnlock } from '@/features/timer/lib/alarm';
import { useStoredValue } from '@/features/timer/lib/stored-value';
import { useTicker } from '@/features/timer/lib/use-ticker';
import { useWakeLock } from '@/features/timer/lib/use-wake-lock';
import { IDLE_SESSION } from '../constants';
import {
    advance,
    buildSchedule,
    catchUp,
    elapsedMs,
    finish,
    formatTimeOfDay,
    pause as pauseSession,
    resume as resumeSession,
    startAt,
    switchTo,
    toMinutes,
} from '../lib/schedule';
import { timekeeperStore } from '../lib/storage';
import type { EventItem, RunSession, TimekeeperConfig, TimekeeperData } from '../types';

function withSession(data: TimekeeperData, session: RunSession): TimekeeperData {
    return session === data.session ? data : { ...data, session };
}

function caughtUp(data: TimekeeperData, now: number): TimekeeperData {
    return withSession(data, catchUp(data.session, data.items, now, data.config.autoAdvance));
}

/**
 * Banks the open segment before a duration or auto-advance change, so a session that is
 * already over the new limit shows overtime instead of being skipped retroactively.
 */
function rebased(data: TimekeeperData, now: number): TimekeeperData {
    return withSession(data, switchTo(data.session, data.session.activeId, now));
}

export function useEventTimekeeper() {
    const data = useStoredValue(timekeeperStore);
    const { items, config, session, isFocusMode } = data;
    const [now, setNow] = useState(() => Date.now());
    const lastTickRef = useRef(now);
    const isRunning = session.status === 'running' || session.status === 'paused';

    useAudioUnlock();
    useWakeLock(isRunning || isFocusMode);

    useTicker(session.status === 'running', (time) => {
        setNow(time);
        const before = timekeeperStore.read();
        timekeeperStore.write((previous) => caughtUp(previous, time));
        const after = timekeeperStore.read();
        const active = after.items.find((item) => item.id === after.session.activeId);
        const lastTick = lastTickRef.current;
        lastTickRef.current = time;
        if (!active || !after.config.soundEnabled) return;
        const limit = active.durationMinutes * 60_000;
        const ranOut =
            before.session.activeId !== active.id ||
            (elapsedMs(before.session, active.id, lastTick) < limit &&
                elapsedMs(after.session, active.id, time) >= limit);
        if (ranOut) playChime();
    });

    /** Applies a user action on top of any auto-advance that is already due. */
    const act = useCallback((change: (data: TimekeeperData, now: number) => TimekeeperData) => {
        unlockAudio();
        const time = Date.now();
        setNow(time);
        timekeeperStore.write((previous) => change(caughtUp(previous, time), time));
    }, []);

    const schedule = useMemo(
        () => buildSchedule(items, config.eventStartTime, session, now),
        [items, config.eventStartTime, session, now],
    );

    const activeIndex = items.findIndex((item) => item.id === session.activeId);
    const activeEvent = schedule[activeIndex] ?? null;
    const nextEvent = activeEvent ? (schedule[activeIndex + 1] ?? null) : null;
    const remainingSeconds = activeEvent
        ? Math.max(0, activeEvent.durationMinutes * 60 - activeEvent.elapsedSeconds)
        : 0;

    const startSchedule = useCallback(
        () => act((prev, time) => (prev.items[0] ? withSession(prev, startAt(prev.items[0].id, time)) : prev)),
        [act],
    );

    const pause = useCallback(
        () => act((prev, time) => withSession(prev, pauseSession(prev.session, time))),
        [act],
    );

    const resume = useCallback(
        () => act((prev, time) => withSession(prev, resumeSession(prev.session, time))),
        [act],
    );

    const stop = useCallback(() => {
        const stopped = timekeeperStore.read().session;
        act((prev) => ({ ...prev, session: IDLE_SESSION }));
        toast('Schedule reset', {
            action: {
                label: 'Undo',
                onClick: () => act((prev) => ({ ...prev, session: stopped })),
            },
        });
    }, [act]);

    const advanceNext = useCallback(
        () => act((prev, time) => withSession(prev, advance(prev.session, prev.items, time))),
        [act],
    );

    const jumpTo = useCallback(
        (index: number) =>
            act((prev, time) => {
                const target = prev.items[index];
                if (!target) return prev;
                const inRun = prev.session.status === 'running' || prev.session.status === 'paused';
                return withSession(
                    prev,
                    inRun ? switchTo(prev.session, target.id, time) : startAt(target.id, time),
                );
            }),
        [act],
    );

    const goToPrevious = useCallback(() => {
        const current = timekeeperStore.read();
        const index = current.items.findIndex((item) => item.id === current.session.activeId);
        if (index > 0) jumpTo(index - 1);
    }, [jumpTo]);

    const addEvent = useCallback(
        (event: EventItem) => act((prev) => ({ ...prev, items: [...prev.items, event] })),
        [act],
    );

    const removeEvent = useCallback(
        (id: string) =>
            act((prev, time) => {
                let next = prev.session;
                if (next.activeId === id) next = advance(next, prev.items, time);
                const items = prev.items.filter((item) => item.id !== id);
                if (items.length === 0 && next.status !== 'idle') next = finish(next, time);
                return { ...prev, items, session: next };
            }),
        [act],
    );

    const updateEvent = useCallback(
        (id: string, updates: Partial<EventItem>) =>
            act((prev, time) => ({
                ...rebased(prev, time),
                items: prev.items.map((item) => (item.id === id ? { ...item, ...updates } : item)),
            })),
        [act],
    );

    const reorderEvents = useCallback(
        (items: EventItem[]) => act((prev) => ({ ...prev, items })),
        [act],
    );

    const adjustDuration = useCallback(
        (id: string, deltaMinutes: number) => {
            const item = timekeeperStore.read().items.find((candidate) => candidate.id === id);
            if (item) updateEvent(id, { durationMinutes: Math.max(1, item.durationMinutes + deltaMinutes) });
        },
        [updateEvent],
    );

    const importEvents = useCallback(
        (imported: EventItem[]) => {
            const { items: oldItems, session: oldSession } = timekeeperStore.read();
            act((prev) => ({ ...prev, items: imported, session: IDLE_SESSION }));
            toast.success(`Imported ${imported.length} sessions`, {
                action: {
                    label: 'Undo',
                    onClick: () => act((prev) => ({ ...prev, items: oldItems, session: oldSession })),
                },
            });
        },
        [act],
    );

    const updateConfig = useCallback(
        (changes: Partial<TimekeeperConfig>) =>
            act((prev, time) => ({
                ...('autoAdvance' in changes ? rebased(prev, time) : prev),
                config: { ...prev.config, ...changes },
            })),
        [act],
    );

    const toggleFocusMode = useCallback(
        () => act((prev) => ({ ...prev, isFocusMode: !prev.isFocusMode })),
        [act],
    );

    const totalDurationMinutes = items.reduce((sum, item) => sum + item.durationMinutes, 0);
    const estimatedEndTime = formatTimeOfDay(toMinutes(config.eventStartTime) + totalDurationMinutes);

    return {
        state: {
            events: schedule,
            activeIndex,
            isRunning,
            isPaused: session.status === 'paused',
            isFinished: session.status === 'finished',
            isFocusMode,
        },
        config,
        items,
        activeEvent,
        nextEvent,
        remainingSeconds,
        totalDurationMinutes,
        estimatedEndTime,
        startSchedule,
        pause,
        resume,
        stop,
        advanceNext,
        goToPrevious,
        jumpTo,
        addEvent,
        removeEvent,
        updateEvent,
        reorderEvents,
        adjustDuration,
        importEvents,
        updateConfig,
        toggleFocusMode,
    };
}
