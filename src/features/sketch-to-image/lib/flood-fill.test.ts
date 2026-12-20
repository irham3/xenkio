import { describe, expect, it } from 'vitest';
import { floodFill } from './flood-fill';

/** A 5 × 3 white image with a black wall down column 2. */
function walled() {
    const data = new Uint8ClampedArray(5 * 3 * 4).fill(255);
    for (let y = 0; y < 3; y++) data.set([0, 0, 0], (y * 5 + 2) * 4);
    return data;
}

const red = (data: Uint8ClampedArray, pixel: number) => data[pixel * 4] === 200 && data[pixel * 4 + 1] === 0;

describe('floodFill', () => {
    it('fills the touching area and stops at a different colour', () => {
        const data = walled();
        floodFill(data, 5, 3, 0, 1, [200, 0, 0]);
        expect([0, 1, 5, 6, 10, 11].every((p) => red(data, p))).toBe(true);
        expect(red(data, 2)).toBe(false);
        expect(red(data, 3)).toBe(false);
    });
});
