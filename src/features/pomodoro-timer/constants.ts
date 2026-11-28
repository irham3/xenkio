import type { PomodoroSession, TimerMode, TimerSettings } from './types';

export const DEFAULT_SETTINGS: TimerSettings = {
    pomodoro: 25,
    shortBreak: 5,
    longBreak: 15,
    longBreakEvery: 4,
    autoStartBreaks: false,
    autoStartPomodoros: false,
    soundEnabled: true,
    notificationsEnabled: false,
};

export const DEFAULT_SESSION: PomodoroSession = {
    mode: 'pomodoro',
    status: 'idle',
    endAt: null,
    remainingMs: 0,
    completed: 0,
    day: '',
};

export const MODES: TimerMode[] = ['pomodoro', 'shortBreak', 'longBreak'];

export const MAX_MINUTES = 180;
export const MAX_LONG_BREAK_EVERY = 12;

export const TIMER_MODES: Record<TimerMode, { label: string }> = {
    pomodoro: { label: 'Pomodoro' },
    shortBreak: { label: 'Short break' },
    longBreak: { label: 'Long break' },
};
