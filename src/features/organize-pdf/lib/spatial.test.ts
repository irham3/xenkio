import { describe, expect, it } from 'vitest';
import { Box, nearestInDirection } from './spatial';

/** A 3-column grid of 100px cells with 10px gaps; the last row holds one cell. */
const cell = (i: number): Box => {
    const left = (i % 3) * 110;
    const top = Math.floor(i / 3) * 110;
    return { left, top, right: left + 100, bottom: top + 100 };
};
const grid = [0, 1, 2, 3, 4, 5, 6].map(cell);

describe('nearestInDirection', () => {
    it('moves along the row and column, and stops at the edges', () => {
        expect(nearestInDirection(grid[4], grid, 'right')).toBe(5);
        expect(nearestInDirection(grid[4], grid, 'left')).toBe(3);
        expect(nearestInDirection(grid[4], grid, 'up')).toBe(1);
        expect(nearestInDirection(grid[1], grid, 'down')).toBe(4);
        expect(nearestInDirection(grid[2], grid, 'right')).toBe(-1);
        expect(nearestInDirection(grid[0], grid, 'up')).toBe(-1);
    });

    it('falls back to the closest box when the row below is short', () => {
        expect(nearestInDirection(grid[5], grid, 'down')).toBe(6);
    });
});
