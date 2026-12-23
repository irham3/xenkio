import { describe, expect, it } from 'vitest';
import { keepInside } from './list-drag';

const list = { top: 100, left: 0, bottom: 500, right: 300 };
const item = { top: 120, left: 10, bottom: 220, right: 110 };

describe('keepInside', () => {
    it('leaves a move inside the list alone and stops it at the edges', () => {
        expect(keepInside({ x: 50, y: 60 }, item, list)).toEqual({ x: 50, y: 60 });
        expect(keepInside({ x: 900, y: 900 }, item, list)).toEqual({ x: 190, y: 280 });
        expect(keepInside({ x: -900, y: -900 }, item, list)).toEqual({ x: -10, y: -20 });
    });

    it('follows a list that the page has scrolled up since the drag began', () => {
        const scrolled = { ...list, top: -300, bottom: 100 };
        expect(keepInside({ x: 0, y: 300 }, item, scrolled)).toEqual({ x: 0, y: -120 });
    });
});
