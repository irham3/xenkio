import { isRecord, readBoolean, readNumber, readOption, readString } from '@/features/timer/lib/parse';
import { createStoredValue } from '@/features/timer/lib/stored-value';
import { DEFAULT_SESSION, DEFAULT_SETTINGS, MAX_LONG_BREAK_EVERY, MAX_MINUTES, MODES } from '../constants';
import type { PomodoroSession, TimerSettings } from '../types';

function parseSettings(raw: unknown): TimerSettings {
    if (!isRecord(raw)) return DEFAULT_SETTINGS;
    const count = (key: 'pomodoro' | 'shortBreak' | 'longBreak' | 'longBreakEvery', max: number) =>
        Math.round(readNumber(raw[key], DEFAULT_SETTINGS[key], 1, max));
    const flag = (key: 'autoStartBreaks' | 'autoStartPomodoros' | 'soundEnabled' | 'notificationsEnabled') =>
        readBoolean(raw[key], DEFAULT_SETTINGS[key]);
    return {
        pomodoro: count('pomodoro', MAX_MINUTES),
        shortBreak: count('shortBreak', MAX_MINUTES),
        longBreak: count('longBreak', MAX_MINUTES),
        longBreakEvery: count('longBreakEvery', MAX_LONG_BREAK_EVERY),
        autoStartBreaks: flag('autoStartBreaks'),
        autoStartPomodoros: flag('autoStartPomodoros'),
        soundEnabled: flag('soundEnabled'),
        notificationsEnabled: flag('notificationsEnabled'),
    };
}

function parseSession(raw: unknown): PomodoroSession {
    if (!isRecord(raw)) return DEFAULT_SESSION;
    const status = readOption(raw.status, ['idle', 'running', 'paused'], 'idle');
    const endAt = typeof raw.endAt === 'number' ? raw.endAt : null;
    return {
        mode: readOption(raw.mode, MODES, 'pomodoro'),
        status: status === 'running' && endAt === null ? 'idle' : status,
        endAt,
        remainingMs: readNumber(raw.remainingMs, 0, 0, MAX_MINUTES * 60_000),
        completed: readNumber(raw.completed, 0, 0, 10_000),
        day: readString(raw.day, ''),
    };
}

export const settingsStore = createStoredValue('xenkio-pomodoro-settings-v1', DEFAULT_SETTINGS, parseSettings);
export const sessionStore = createStoredValue('xenkio-pomodoro-session-v1', DEFAULT_SESSION, parseSession);
