import { describe, expect, it } from 'vitest';
import type { PomodoroSession, TimerSettings } from '../types';
import { catchUp, pause, remainingMs, start } from './cycle';

const settings: TimerSettings = {
    pomodoro: 25,
    shortBreak: 5,
    longBreak: 15,
    longBreakEvery: 2,
    autoStartBreaks: true,
    autoStartPomodoros: true,
    soundEnabled: false,
    notificationsEnabled: false,
};
const idle: PomodoroSession = { mode: 'pomodoro', status: 'idle', endAt: null, remainingMs: 0, completed: 0, day: '' };
const t0 = new Date(2026, 0, 1, 9, 0).getTime();
const minutes = (count: number) => count * 60_000;
const running = start(idle, settings, t0);

describe('pomodoro cycle', () => {
    it('applies every phase that ended while the tab was away', () => {
        const back = catchUp(running, settings, t0 + minutes(72));
        expect(back.finished).toEqual(['pomodoro', 'shortBreak', 'pomodoro', 'longBreak']);
        expect(back.session.mode).toBe('pomodoro');
        expect(back.session.completed).toBe(2);
        expect(remainingMs(back.session, settings, t0 + minutes(72))).toBe(minutes(23));
        expect(catchUp(back.session, settings, t0 + minutes(73)).session).toBe(back.session);
    });

    it('stops after one phase without auto-start, and never chains after half a day', () => {
        const manual = catchUp(running, { ...settings, autoStartBreaks: false }, t0 + minutes(90));
        expect([manual.session.mode, manual.session.status]).toEqual(['shortBreak', 'idle']);
        expect(catchUp(running, settings, t0 + minutes(60 * 24)).finished).toHaveLength(1);
    });

    it('resumes a paused phase with the exact remainder', () => {
        const paused = pause(running, settings, t0 + 90_500);
        expect(remainingMs(start(paused, settings, t0 + minutes(40)), settings, t0 + minutes(41))).toBe(
            minutes(25) - 150_500,
        );
    });
});
