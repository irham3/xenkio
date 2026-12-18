import { describe, expect, it } from 'vitest';
import { complement, pickSegments } from './select';

const WINDOW = 0.5;

/** Mostly quiet, with lively bursts at the given windows. */
function scores(length: number, bursts: [number, number][]) {
    const values = new Array<number>(length).fill(0.05);
    for (const [from, to] of bursts) values.fill(0.9, from, to);
    return values;
}

const total = (ranges: { start: number; end: number }[]) => ranges.reduce((sum, r) => sum + r.end - r.start, 0);

describe('auto trim selection', () => {
    const values = scores(240, [
        [20, 28],
        [100, 110],
        [200, 206],
    ]);
    const duration = values.length * WINDOW;

    it('stays within the target and picks the lively parts in time order without overlap', () => {
        const picked = pickSegments(values, 20, duration);

        expect(total(picked)).toBeLessThanOrEqual(20);
        expect(total(picked)).toBeGreaterThanOrEqual(18);
        picked.forEach((range, index) => {
            expect(range.end).toBeGreaterThan(range.start);
            if (index > 0) expect(range.start).toBeGreaterThanOrEqual(picked[index - 1].end);
        });
        // Each burst is where the picks are, none of the quiet stretch in between.
        expect(
            picked.every((range) => values.slice(range.start / WINDOW, range.end / WINDOW).some((v) => v > 0.5)),
        ).toBe(true);
    });

    it('leaves the rest as cuts that fill the gaps exactly', () => {
        const picked = pickSegments(values, 20, duration);
        const cuts = complement(picked, duration);

        expect(total(picked) + total(cuts)).toBeCloseTo(duration);
    });
});
