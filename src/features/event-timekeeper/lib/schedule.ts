import type { EventItem, EventStatus, RunSession, ScheduleEvent } from '../types';

export function toMinutes(time: string): number {
    const match = /^(\d{1,2}):(\d{2})/.exec(time);
    return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
}

/** HH:mm for a minute count, wrapping past midnight. */
export function formatTimeOfDay(totalMinutes: number): string {
    const minutes = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function elapsedMs(session: RunSession, id: string, now: number): number {
    const open =
        session.activeId === id && session.segmentStartedAt !== null
            ? Math.max(0, now - session.segmentStartedAt)
            : 0;
    return (session.elapsedMs[id] ?? 0) + open;
}

function pausedMs(session: RunSession, id: string, now: number): number {
    const open =
        session.activeId === id && session.pausedAt !== null ? Math.max(0, now - session.pausedAt) : 0;
    return (session.pausedMs[id] ?? 0) + open;
}

/** Banks the open segment, then makes `id` active with the same running or paused status. */
export function switchTo(session: RunSession, id: string | null, now: number): RunSession {
    const previous = session.activeId;
    return {
        ...session,
        activeId: id,
        elapsedMs: previous
            ? { ...session.elapsedMs, [previous]: elapsedMs(session, previous, now) }
            : session.elapsedMs,
        pausedMs: previous
            ? { ...session.pausedMs, [previous]: pausedMs(session, previous, now) }
            : session.pausedMs,
        segmentStartedAt: session.status === 'running' ? now : null,
        pausedAt: session.status === 'paused' ? now : null,
    };
}

export function startAt(id: string, now: number): RunSession {
    return { status: 'running', activeId: id, segmentStartedAt: now, pausedAt: null, elapsedMs: {}, pausedMs: {} };
}

export function pause(session: RunSession, now: number): RunSession {
    if (session.status !== 'running') return session;
    return switchTo({ ...switchTo(session, session.activeId, now), status: 'paused' }, session.activeId, now);
}

export function resume(session: RunSession, now: number): RunSession {
    if (session.status !== 'paused') return session;
    return switchTo({ ...switchTo(session, session.activeId, now), status: 'running' }, session.activeId, now);
}

export function finish(session: RunSession, now: number): RunSession {
    return {
        ...switchTo(session, null, now),
        status: 'finished',
        segmentStartedAt: null,
        pausedAt: null,
    };
}

export function advance(session: RunSession, items: EventItem[], now: number): RunSession {
    const index = items.findIndex((item) => item.id === session.activeId);
    if (index < 0) return session;
    const next = items[index + 1];
    return next ? switchTo(session, next.id, now) : finish(session, now);
}

/**
 * Auto-advance for every session whose time ran out up to `now`. Each next session starts at
 * the moment the previous one ran out. The last session stays on and counts overtime, and so
 * does a session that was already over time when its current segment began.
 */
export function catchUp(
    session: RunSession,
    items: EventItem[],
    now: number,
    autoAdvance: boolean,
): RunSession {
    let current = session;
    while (autoAdvance && current.status === 'running' && current.segmentStartedAt !== null) {
        const index = items.findIndex((item) => item.id === current.activeId);
        const next = items[index + 1];
        if (index < 0 || !next) break;
        const left = items[index].durationMinutes * 60_000 - (current.elapsedMs[items[index].id] ?? 0);
        const ranOutAt = current.segmentStartedAt + left;
        if (left <= 0 || now < ranOutAt) break;
        current = switchTo(current, next.id, ranOutAt);
    }
    return current;
}

export function buildSchedule(
    items: EventItem[],
    startTime: string,
    session: RunSession,
    now: number,
): ScheduleEvent[] {
    const activeIndex = items.findIndex((item) => item.id === session.activeId);
    let plannedStart = toMinutes(startTime) * 60;
    let actualStart = plannedStart;

    return items.map((item, index) => {
        let status: EventStatus = 'upcoming';
        if (session.status === 'finished' || index < activeIndex) status = 'completed';
        else if (index === activeIndex) status = 'ongoing';

        const planned = item.durationMinutes * 60;
        const elapsed = Math.floor(elapsedMs(session, item.id, now) / 1000);
        const paused = Math.floor(pausedMs(session, item.id, now) / 1000);
        let used = planned;
        if (status === 'completed') used = elapsed + paused;
        else if (status === 'ongoing') used = Math.max(planned, elapsed) + paused;

        const event: ScheduleEvent = {
            ...item,
            startTime: formatTimeOfDay(plannedStart / 60),
            endTime: formatTimeOfDay((plannedStart + planned) / 60),
            actualStartTime: formatTimeOfDay(actualStart / 60),
            actualEndTime: formatTimeOfDay((actualStart + used) / 60),
            status,
            elapsedSeconds: elapsed,
            delayMinutes: Math.round((actualStart - plannedStart) / 60),
        };
        plannedStart += planned;
        actualStart += used;
        return event;
    });
}
