import { describe, expect, it } from 'vitest';
import { convertTimestamp, getRelativeTime, parseTimestamp } from './timestamp-utils';

describe('parseTimestamp', () => {
    it('detects the unit from the size', () => {
        expect(parseTimestamp('1700000000')).toEqual({ ms: 1_700_000_000_000, unit: 'seconds' });
        expect(parseTimestamp('1700000000123')).toEqual({ ms: 1_700_000_000_123, unit: 'milliseconds' });
        expect(parseTimestamp('1700000000123456')).toEqual({ ms: 1_700_000_000_123, unit: 'microseconds' });
        expect(parseTimestamp('1700000000123456789')?.unit).toBe('nanoseconds');
        expect(parseTimestamp('-86400')?.ms).toBe(-86_400_000);
    });

    it('keeps fractional seconds exact despite float noise', () => {
        expect(parseTimestamp('1.001')?.ms).toBe(1001);
        expect(parseTimestamp('1.005')?.ms).toBe(1005);
        expect(parseTimestamp('1700000000.123')?.ms).toBe(1_700_000_000_123);
    });

    it('rejects anything that is not a plain number', () => {
        for (const bad of ['', 'abc', '1e3', '0x10', '1,000', '1.']) expect(parseTimestamp(bad), bad).toBeNull();
    });
});

describe('convertTimestamp', () => {
    it('formats UTC and flags out-of-range or invalid dates', () => {
        expect(convertTimestamp(0, 'UTC').iso).toBe('1970-01-01T00:00:00.000Z');
        expect(convertTimestamp(1_700_000_000_000, 'UTC').utc).toBe('Tue, 14 Nov 2023 22:13:20 GMT');
        expect(convertTimestamp(1e16, 'UTC').isValid).toBe(false);
        expect(convertTimestamp(-62_135_596_800_000, 'UTC').error).toMatch(/outside/);
    });

    it('describes relative time in both directions', () => {
        const now = new Date(1_700_000_000_000);
        expect(getRelativeTime(new Date(now.getTime() - 3 * 3_600_000), now)).toBe('3 hours ago');
        expect(getRelativeTime(new Date(now.getTime() + 2 * 86_400_000), now)).toBe('in 2 days');
    });
});
