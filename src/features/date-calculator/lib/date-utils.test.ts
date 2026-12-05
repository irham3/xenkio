import { describe, expect, it } from 'vitest';
import {
    addToDate,
    calculateDateDifference as diff,
    getDayOfYear,
    getWeekNumber,
    parseDateString,
    toDateString,
} from './date-utils';
import type { DateUnit } from '../types';

const d = (text: string): Date => {
    const date = parseDateString(text);
    if (!date) throw new Error(`bad date ${text}`);
    return date;
};
const add = (date: string, n: number, unit: DateUnit) => {
    const result = addToDate(d(date), n, unit);
    return result && toDateString(result);
};

describe('date utils', () => {
    it('adds months and years with month-end clamping', () => {
        expect(parseDateString('2025-02-29')).toBeNull();
        expect(add('2025-01-31', 1, 'months')).toBe('2025-02-28');
        expect(add('2024-02-29', 1, 'years')).toBe('2025-02-28');
        expect(add('2024-03-31', -1, 'months')).toBe('2024-02-29');
    });

    it('skips weekends when adding weekdays', () => {
        expect(add('2026-07-03', 1, 'weekdays')).toBe('2026-07-06');
        expect(add('2026-07-06', -1, 'weekdays')).toBe('2026-07-03');
    });

    it('returns null outside year 1-9999', () => {
        expect(add('9999-12-31', 1, 'days')).toBeNull();
    });

    it('measures differences across daylight saving changes', () => {
        expect(diff(d('2026-03-01'), d('2026-04-01')).totalDays).toBe(31);
        const monthEnd = diff(d('2025-03-01'), d('2025-01-31'));
        expect([monthEnd.months, monthEnd.days]).toEqual([1, 1]);
        const week = diff(d('2026-07-06'), d('2026-07-13'));
        expect([week.weekdaysOnly, week.weekendsOnly]).toEqual([5, 2]);
        const inclusive = diff(d('2026-07-06'), d('2026-07-06'), true);
        expect([inclusive.totalDays, inclusive.weekdaysOnly]).toEqual([1, 1]);
    });

    it('numbers days and ISO weeks', () => {
        expect(getDayOfYear(d('2024-12-31'))).toBe(366);
        expect(getDayOfYear(d('2025-12-31'))).toBe(365);
        expect(getWeekNumber(d('2021-01-03'))).toBe(53);
        expect(getWeekNumber(d('2024-12-30'))).toBe(1);
        expect(getWeekNumber(d('2026-01-01'))).toBe(1);
    });
});
