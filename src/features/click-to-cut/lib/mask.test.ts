import { describe, expect, it } from 'vitest';
import { boxFit, clipToBox, refine } from './mask';

/** A 9 x 9 mask with a 3 x 3 square in the middle. */
const square = () =>
    Uint8Array.from({ length: 81 }, (_, i) =>
        Math.abs((i % 9) - 4) < 2 && Math.abs(Math.floor(i / 9) - 4) < 2 ? 1 : 0,
    );
const count = (mask: Uint8Array) => mask.filter((value) => value > 127).length;

describe('click to cut masks', () => {
    it('scores the fit to a drawn box and clips to it', () => {
        expect(boxFit(square(), 9, { x0: 3, y0: 3, x1: 6, y1: 6 })).toBe(1);
        expect(boxFit(square(), 9, { x0: 0, y0: 0, x1: 2, y1: 2 })).toBe(0);
        const mask = square();
        clipToBox(mask, 9, { x0: 0, y0: 0, x1: 4, y1: 9 });
        expect(count(mask.map((value) => value * 255))).toBe(3);
    });

    it('grows, shrinks and softens the selection', () => {
        expect(count(refine(square(), 9, 9, 0, 0))).toBe(9);
        expect(count(refine(square(), 9, 9, 1, 0))).toBe(25);
        expect(count(refine(square(), 9, 9, -1, 0))).toBe(1);
        const soft = refine(square(), 9, 9, 0, 1);
        expect(soft[2 * 9 + 4]).toBeGreaterThan(0);
        expect(soft[2 * 9 + 4]).toBeLessThan(255);
    });
});
