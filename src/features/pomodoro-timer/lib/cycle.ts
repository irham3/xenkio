import type { PomodoroSession, TimerMode, TimerSettings } from '../types';

/** Beyond this gap the user has clearly left: finish the phase but do not chain new ones. */
const STALE_MS = 12 * 60 * 60 * 1000;

export function dayKey(time: number): string {
    const date = new Date(time);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fullMs(mode: TimerMode, settings: TimerSettings): number {
    return settings[mode] * 60_000;
}

export function remainingMs(session: PomodoroSession, settings: TimerSettings, now: number): number {
    if (session.status === 'idle') return fullMs(session.mode, settings);
    if (session.status === 'paused') return session.remainingMs;
    return Math.max(0, (session.endAt ?? now) - now);
}

export function completedToday(session: PomodoroSession, now: number): number {
    return session.day === dayKey(now) ? session.completed : 0;
}

export function selectMode(session: PomodoroSession, mode: TimerMode): PomodoroSession {
    return { ...session, mode, status: 'idle', endAt: null, remainingMs: 0 };
}

export function start(session: PomodoroSession, settings: TimerSettings, now: number): PomodoroSession {
    if (session.status === 'running') return session;
    return { ...session, status: 'running', endAt: now + remainingMs(session, settings, now) };
}

export function pause(session: PomodoroSession, settings: TimerSettings, now: number): PomodoroSession {
    if (session.status !== 'running') return session;
    return { ...session, status: 'paused', endAt: null, remainingMs: remainingMs(session, settings, now) };
}

/** Applies every phase that ended up to `now`; auto-started phases follow each other without gaps. */
export function catchUp(
    session: PomodoroSession,
    settings: TimerSettings,
    now: number,
): { session: PomodoroSession; finished: TimerMode[] } {
    const finished: TimerMode[] = [];
    const isStale = session.endAt !== null && now - session.endAt > STALE_MS;
    let current = session;

    while (current.status === 'running' && current.endAt !== null && now >= current.endAt) {
        const { mode, endAt } = current;
        finished.push(mode);
        let { completed, day } = current;
        let next: TimerMode = 'pomodoro';
        if (mode === 'pomodoro') {
            completed = completedToday(current, endAt) + 1;
            day = dayKey(endAt);
            next = completed % settings.longBreakEvery === 0 ? 'longBreak' : 'shortBreak';
        }
        const autoStart = next === 'pomodoro' ? settings.autoStartPomodoros : settings.autoStartBreaks;
        const idle = selectMode({ ...current, completed, day }, next);
        current =
            autoStart && !isStale
                ? { ...idle, status: 'running', endAt: endAt + fullMs(next, settings) }
                : idle;
    }

    return { session: current, finished };
}
