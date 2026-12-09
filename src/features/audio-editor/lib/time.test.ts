import { describe, expect, it } from 'vitest';
import { formatTime, parseTime } from './time';

describe('parseTime', () => {
    it('reads plain seconds and clock forms', () => {
        expect(parseTime('62.5')).toBe(62.5);
        expect(parseTime('1:02.5')).toBe(62.5);
        expect(parseTime(' 1:01:02.25 ')).toBe(3662.25);
        expect(parseTime('0,5')).toBe(0.5);
        expect(parseTime('.5')).toBe(0.5);
    });

    it('rejects text that is not a time', () => {
        for (const text of ['', 'abc', '1:75', '-3', '1::2', '1:2:3:4', '1.5:20']) {
            expect(parseTime(text), text).toBeNull();
        }
    });

    it('round-trips with formatTime', () => {
        expect(formatTime(62.5)).toBe('1:02.50');
        expect(formatTime(3662.25)).toBe('1:01:02.25');
        expect(parseTime(formatTime(754.32))).toBeCloseTo(754.32, 5);
    });
});
