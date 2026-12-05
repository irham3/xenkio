import { describe, expect, it } from 'vitest';
import type { EventItem } from '../types';
import { advance, buildSchedule, catchUp, elapsedMs, pause, resume, startAt, switchTo } from './schedule';

const item = (id: string, durationMinutes: number): EventItem => ({
    id,
    title: id,
    presenter: '-',
    durationMinutes,
    notes: '',
});
const items = [item('a', 10), item('b', 5), item('c', 20)];
const minutes = (count: number) => count * 60_000;

describe('event schedule', () => {
    it('catches up hidden minutes and leaves the last session in overtime', () => {
        const caught = catchUp(startAt('a', 0), items, minutes(22), true);
        expect(caught.activeId).toBe('c');
        expect(elapsedMs(caught, 'a', minutes(22))).toBe(minutes(10));
        expect(elapsedMs(caught, 'c', minutes(22))).toBe(minutes(7));
        expect(catchUp(caught, items, minutes(90), true)).toBe(caught);
        // Going back to a used-up session does not bounce forward again.
        const back = switchTo(caught, 'b', minutes(23));
        expect(catchUp(back, items, minutes(30), true)).toBe(back);
    });

    it('turns a pause into delay for later sessions', () => {
        const resumed = resume(pause(startAt('a', 0), minutes(3)), minutes(7));
        expect(elapsedMs(resumed, 'a', minutes(8))).toBe(minutes(4));
        const second = advance(resumed, items, minutes(14));
        const schedule = buildSchedule(items, '23:55', second, minutes(14));
        expect(schedule.map((event) => [event.startTime, event.actualStartTime, event.delayMinutes])).toEqual([
            ['23:55', '23:55', 0],
            ['00:05', '00:09', 4],
            ['00:10', '00:14', 4],
        ]);
        expect(advance(switchTo(second, 'c', minutes(15)), items, minutes(16)).status).toBe('finished');
    });
});
