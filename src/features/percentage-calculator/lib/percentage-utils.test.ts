import { describe, expect, it } from 'vitest';
import { formatNumber, parseNumber } from './percentage-utils';

describe('percentage utils', () => {
    it.each([
        ['1,234.5', 1234.5],
        ['1,000', 1000],
        ['8,5', 8.5],
        ['−12', -12],
        ['.5', 0.5],
        ['5.', 5],
        ['1e5', 100000],
        [' 1 000 ', 1000],
    ])('parses %s', (text, value) => {
        expect(parseNumber(text)).toBe(value);
    });

    it.each(['', '-', '.', '1,2,3', '1.2.3', 'abc', '0x10', 'Infinity', '1e999'])('rejects "%s"', (bad) => {
        expect(parseNumber(bad)).toBeNaN();
    });

    it('formats without noise', () => {
        expect(formatNumber(0.00001234)).toBe('0.00001234');
        expect(formatNumber(0.1 + 0.2)).toBe('0.3');
        expect(formatNumber(1234567.891011)).toBe('1,234,567.891');
        expect(formatNumber(-0)).toBe('0');
        expect(formatNumber(Number.NaN)).toBe('Not available');
    });
});
