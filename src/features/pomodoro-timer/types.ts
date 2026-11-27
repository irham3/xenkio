export type TimerMode = 'pomodoro' | 'shortBreak' | 'longBreak';

export interface TimerSettings {
    pomodoro: number; // minutes
    shortBreak: number;
    longBreak: number;
    longBreakEvery: number; // focus sessions per long break
    autoStartBreaks: boolean;
    autoStartPomodoros: boolean;
    soundEnabled: boolean;
    notificationsEnabled: boolean;
}

export interface PomodoroSession {
    mode: TimerMode;
    status: 'idle' | 'running' | 'paused';
    endAt: number | null; // epoch ms while running
    remainingMs: number; // frozen value while paused
    completed: number; // focus sessions finished on `day`
    day: string; // local YYYY-MM-DD
}
