import { describe, expect, it } from 'vitest';
import type { TextRun } from '../types';
import { findInRuns } from './search';

const run = (text: string): TextRun => ({
    id: '0:0',
    text,
    x: 10,
    baseline: 50,
    width: 100,
    size: 10,
    family: 'sans',
    bold: false,
    italic: false,
});

describe('findInRuns', () => {
    it('finds every occurrence ignoring case and places it along the line', () => {
        const hits = findInRuns([run('ab AB cd')], 'ab', 3);
        expect(hits).toHaveLength(2);
        expect(hits[0].x).toBeCloseTo(10);
        expect(hits[1].x).toBeCloseTo(10 + (100 * 3) / 8);
        expect(hits[0].pageKey).toBe(3);
    });

    it('returns nothing for a blank query', () => {
        expect(findInRuns([run('abc')], '  ', 0)).toEqual([]);
    });
});
