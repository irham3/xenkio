import { describe, expect, it } from 'vitest';
import { regionBetween, setEdge, timeAfterCut, timeAfterTrim, toFrames } from './region';

describe('region maths', () => {
    it('orders and clamps a dragged region, and treats a click as no region', () => {
        expect(regionBetween(8, 2, 10)).toEqual({ start: 2, end: 8 });
        expect(regionBetween(-1, 12, 10)).toEqual({ start: 0, end: 10 });
        expect(regionBetween(3, 3.001, 10)).toBeNull();
    });

    it('sets one edge, swapping when it crosses the other', () => {
        expect(setEdge({ start: 2, end: 5 }, 'start', 7, 10)).toEqual({ start: 5, end: 7 });
        expect(setEdge(null, 'end', 4, 10)).toEqual({ start: 0, end: 4 });
        expect(setEdge(null, 'start', 4, 10)).toEqual({ start: 4, end: 10 });
    });

    it('moves time points after a cut or trim', () => {
        const cut = { start: 2, end: 5 };
        expect(timeAfterCut(1, cut)).toBe(1);
        expect(timeAfterCut(3, cut)).toBe(2);
        expect(timeAfterCut(9, cut)).toBe(6);
        expect(timeAfterTrim(9, cut)).toBe(3);
        expect(timeAfterTrim(1, cut)).toBe(0);
    });

    it('converts to whole frames inside the clip', () => {
        expect(toFrames({ start: 0.5, end: 2 }, 100, 150)).toEqual({ from: 50, to: 150 });
    });
});
