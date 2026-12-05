import { describe, expect, it } from 'vitest';
import type { TimerData } from '../types';
import { formatClock, pauseTimer, remainingMs, startTimer, tickTimer } from './countdown';

const idle = { status: 'idle', endAt: null, remainingMs: 0, totalMs: 0 } as const;
const config = { label: '', soundEnabled: false } as const;
const countdown: TimerData = { config: { ...config, mode: 'countdown', duration: 60, deadline: '' }, session: idle };

describe('countdown', () => {
    it('keeps the exact remainder across pause and resume', () => {
        const paused = pauseTimer(startTimer(countdown, 1_000), 11_500);
        expect(remainingMs(paused, 999_999)).toBe(49_500);
        const resumed = startTimer(paused, 100_000);
        expect(remainingMs(resumed, 110_000)).toBe(39_500);
        expect(resumed.session.totalMs).toBe(60_000);
        expect(tickTimer(resumed, 149_499)).toBe(resumed);
        expect(tickTimer(resumed, 900_000).session.status).toBe('done');
    });

    it('counts down to a target time and cannot be paused', () => {
        const target = new Date(2026, 0, 1, 12, 0).getTime();
        const deadline: TimerData = {
            config: { ...config, mode: 'deadline', duration: 0, deadline: '2026-01-01T12:00' },
            session: idle,
        };
        expect(remainingMs(startTimer(deadline, target - 5_000), target - 2_000)).toBe(2_000);
        expect(startTimer(deadline, target + 1)).toBe(deadline);
        expect(pauseTimer(startTimer(deadline, target - 5_000), target - 1).session.status).toBe('running');
    });

    it('formats clocks', () => {
        expect(formatClock(59)).toBe('00:59');
        expect(formatClock(3_661)).toBe('01:01:01');
        expect(formatClock(99 * 3600 + 59 * 60 + 59)).toBe('99:59:59');
    });
});
