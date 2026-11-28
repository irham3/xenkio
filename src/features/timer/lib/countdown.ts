import type { TimerConfig, TimerData } from '../types';

export function secondsLeft(ms: number): number {
    return Math.max(0, Math.ceil(ms / 1000));
}

/** MM:SS, or HH:MM:SS from one hour up. Hours are not wrapped into days. */
export function formatClock(totalSeconds: number): string {
    const seconds = Math.floor(Math.abs(totalSeconds));
    const hours = Math.floor(seconds / 3600);
    const parts = [Math.floor((seconds % 3600) / 60), seconds % 60];
    if (hours > 0) parts.unshift(hours);
    return parts.map((part) => String(part).padStart(2, '0')).join(':');
}

/** Length the timer would run if started at `now`. A past or empty target gives 0. */
export function plannedMs(config: TimerConfig, now: number): number {
    if (config.mode === 'countdown') return config.duration * 1000;
    const target = new Date(config.deadline).getTime();
    return Number.isNaN(target) ? 0 : Math.max(0, target - now);
}

export function remainingMs({ config, session }: TimerData, now: number): number {
    if (session.status === 'idle') return plannedMs(config, now);
    if (session.status === 'running') return Math.max(0, (session.endAt ?? now) - now);
    return session.remainingMs;
}

export function startTimer(data: TimerData, now: number): TimerData {
    const { config, session } = data;
    if (session.status === 'running') return data;
    const resuming = session.status === 'paused';
    const length = resuming ? session.remainingMs : plannedMs(config, now);
    if (length <= 0) return data;
    return {
        config,
        session: {
            status: 'running',
            endAt: now + length,
            remainingMs: length,
            totalMs: resuming ? session.totalMs : length,
        },
    };
}

/** A target-time countdown cannot be paused: the target does not move. */
export function pauseTimer(data: TimerData, now: number): TimerData {
    if (data.session.status !== 'running' || data.config.mode === 'deadline') return data;
    return {
        ...data,
        session: { ...data.session, status: 'paused', endAt: null, remainingMs: remainingMs(data, now) },
    };
}

export function tickTimer(data: TimerData, now: number): TimerData {
    const { session } = data;
    if (session.status !== 'running' || session.endAt === null || now < session.endAt) return data;
    return { ...data, session: { ...session, status: 'done', endAt: null, remainingMs: 0 } };
}
