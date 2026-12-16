import { describe, expect, it } from 'vitest';
import { placement } from './placement';

const VIEW = [10, 20, 210, 320];

describe('placement', () => {
    it('covers the visible box at every page rotation', () => {
        for (const rotate of [0, 90, 180, -90]) {
            const at = placement(VIEW, rotate);
            const turn = (at.rotate * Math.PI) / 180;
            const corners = [
                [0, 0],
                [at.width, at.height],
            ].map(([u, v]) => [
                Math.round(at.x + u * Math.cos(turn) - v * Math.sin(turn)),
                Math.round(at.y + u * Math.sin(turn) + v * Math.cos(turn)),
            ]);
            expect(corners.map((corner) => corner[0]).sort((a, b) => a - b)).toEqual([10, 210]);
            expect(corners.map((corner) => corner[1]).sort((a, b) => a - b)).toEqual([20, 320]);
        }
    });

    it('turns the picture the same way the page is turned back', () => {
        // On a page turned 90 degrees clockwise, the shown bottom left is the page's bottom right.
        expect(placement(VIEW, 90)).toMatchObject({ x: 210, y: 20, rotate: 90 });
    });
});
