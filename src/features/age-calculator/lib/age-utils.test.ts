import { describe, expect, it } from 'vitest';
import { calculateAge, calculateAgeDetails, parseDateString } from './age-utils';

const d = (text: string): Date => {
    const date = parseDateString(text);
    if (!date) throw new Error(`bad date ${text}`);
    return date;
};
const age = (a: string, b: string) => Object.values(calculateAge(d(a), d(b)));

describe('age utils', () => {
    it('rejects impossible dates', () => {
        expect(parseDateString('2023-02-30')).toBeNull();
        expect(parseDateString('2023-13-01')).toBeNull();
        expect(parseDateString('')).toBeNull();
    });

    it('counts years, months and days across month ends and leap days', () => {
        expect(age('2000-01-31', '2000-03-01')).toEqual([0, 1, 1]);
        expect(age('2000-02-29', '2001-02-28')).toEqual([1, 0, 0]);
        expect(age('2000-02-29', '2004-02-28')).toEqual([3, 11, 30]);
        expect(age('1990-06-15', '2026-06-15')).toEqual([36, 0, 0]);
    });

    it('finds the next birthday', () => {
        const today = calculateAgeDetails(d('1990-06-15'), d('2026-06-15'));
        expect([today.daysUntilBirthday, today.turningAge]).toEqual([0, 36]);
        expect(calculateAgeDetails(d('1990-06-15'), d('2026-06-14')).daysUntilBirthday).toBe(1);
        expect(calculateAgeDetails(d('1990-06-15'), d('2026-06-16')).turningAge).toBe(37);
        expect(calculateAgeDetails(d('2026-01-01'), d('2026-01-01')).turningAge).toBe(1);
    });

    it('counts total days without daylight saving drift', () => {
        expect(calculateAgeDetails(d('2026-03-01'), d('2026-04-01')).totalDays).toBe(31);
        expect(calculateAgeDetails(d('2000-01-01'), d('2001-01-01')).totalDays).toBe(366);
    });
});
