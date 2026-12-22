import { describe, expect, it } from 'vitest';
import { turnOrientation } from './layout';

describe('turnOrientation', () => {
    it('turns plain, camera-rotated and mirrored images clockwise', () => {
        expect([0, 90, 180, 270, 360].map((rotation) => turnOrientation(1, rotation))).toEqual([1, 6, 3, 8, 1]);
        expect(turnOrientation(6, 90)).toBe(3);
        expect([0, 90, 180, 270].map((rotation) => turnOrientation(2, rotation))).toEqual([2, 7, 4, 5]);
    });
});
