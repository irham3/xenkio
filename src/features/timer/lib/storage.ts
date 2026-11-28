import type { TimerData } from '../types';
import { isRecord, readBoolean, readNumber, readOption, readString } from './parse';
import { createStoredValue } from './stored-value';

export const MAX_DURATION_SECONDS = 99 * 3600 + 59 * 60 + 59;

export const DEFAULT_TIMER: TimerData = {
    config: { mode: 'countdown', duration: 300, deadline: '', label: '', soundEnabled: true },
    session: { status: 'idle', endAt: null, remainingMs: 0, totalMs: 0 },
};

function parseTimer(raw: unknown): TimerData {
    if (!isRecord(raw) || !isRecord(raw.config) || !isRecord(raw.session)) return DEFAULT_TIMER;
    const { config, session } = raw;
    const defaults = DEFAULT_TIMER.config;
    const status = readOption(session.status, ['idle', 'running', 'paused', 'done'], 'idle');
    const endAt = typeof session.endAt === 'number' ? session.endAt : null;
    return {
        config: {
            mode: readOption(config.mode, ['countdown', 'deadline'], defaults.mode),
            duration: readNumber(config.duration, defaults.duration, 0, MAX_DURATION_SECONDS),
            deadline: readString(config.deadline, defaults.deadline),
            label: readString(config.label, defaults.label),
            soundEnabled: readBoolean(config.soundEnabled, defaults.soundEnabled),
        },
        session:
            status === 'running' && endAt === null
                ? DEFAULT_TIMER.session
                : {
                      status,
                      endAt,
                      remainingMs: readNumber(session.remainingMs, 0, 0, Number.MAX_SAFE_INTEGER),
                      totalMs: readNumber(session.totalMs, 0, 0, Number.MAX_SAFE_INTEGER),
                  },
    };
}

export const timerStore = createStoredValue('xenkio-timer-v1', DEFAULT_TIMER, parseTimer);
