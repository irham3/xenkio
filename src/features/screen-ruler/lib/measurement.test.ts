import { describe, expect, it } from 'vitest';
import { distanceBetween, getRulerStep, parseDistance, rectFromPoints } from './measurement';

describe('screen ruler measurement', () => {
    it('measures straight-line distance and normalises a box from any corner', () => {
        expect(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
        expect(rectFromPoints({ x: 10, y: 8 }, { x: 4, y: 2 })).toEqual({ x: 4, y: 2, width: 6, height: 6 });
    });

    it('accepts a comma decimal and rejects zero, negatives and text', () => {
        expect(parseDistance(' 2,5 ')).toBe(2.5);
        expect(parseDistance('0')).toBeNull();
        expect(parseDistance('-1')).toBeNull();
        expect(parseDistance('abc')).toBeNull();
    });

    it('picks a wider ruler step as the zoom drops', () => {
        expect(getRulerStep(1)).toBe(100);
        expect(getRulerStep(0.1)).toBe(1000);
        expect(getRulerStep(0.001)).toBe(10000);
    });
});
