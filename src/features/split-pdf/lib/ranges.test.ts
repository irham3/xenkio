import { describe, expect, it } from 'vitest';
import { formatPageRanges, parsePageRanges } from './ranges';

describe('parsePageRanges', () => {
    it('reads pages, ranges, open ends and reversed ranges', () => {
        expect(parsePageRanges('1-3, 5; 8-', 9)).toEqual({ groups: [[1, 2, 3], [5], [8, 9]] });
        expect(parsePageRanges('-2', 9)).toEqual({ groups: [[1, 2]] });
        expect(parsePageRanges('3–1', 9)).toEqual({ groups: [[3, 2, 1]] });
    });

    it.each(['', ' , ', 'abc', '1--2', '0', '2-10', '99999999999999999999'])('rejects %j', (input) => {
        expect(parsePageRanges(input, 9)).toHaveProperty('error');
    });
});

describe('formatPageRanges', () => {
    it('collapses runs and ignores order', () => {
        expect(formatPageRanges([5, 1, 2, 3, 7, 8])).toBe('1-3, 5, 7-8');
        expect(formatPageRanges([])).toBe('');
    });
});
