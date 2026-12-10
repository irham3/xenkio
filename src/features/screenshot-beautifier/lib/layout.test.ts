import { describe, expect, it } from 'vitest';
import { boxFromPoints, frameInsets, layoutScene, MAX_PIXELS, outputScale } from './layout';

describe('layoutScene', () => {
    it('fits the canvas around the frame and padding', () => {
        const layout = layoutScene(1000, 500, 'macos', 'auto', 10);
        expect(frameInsets('macos', 1000, 500).top).toBe(44);
        expect(layout).toMatchObject({ width: 1108, height: 652, scale: 1 });
        expect(layout.image).toEqual({ x: 54, y: 98, width: 1000, height: 500 });
    });

    it('scales and centres inside a fixed size', () => {
        const layout = layoutScene(2000, 2000, 'none', 'og', 10);
        expect(layout).toMatchObject({ width: 1200, height: 630 });
        expect(layout.image.height).toBeCloseTo(504);
        expect(layout.image.x).toBeCloseTo((1200 - 504) / 2);
        expect(layout.image.y).toBeCloseTo(63);
    });

    it('keeps the export within what a canvas can hold', () => {
        expect(outputScale(1200, 630, 2)).toBe(2);
        const scale = outputScale(5000, 3000, 2);
        expect(5000 * scale * 3000 * scale).toBeLessThanOrEqual(MAX_PIXELS + 1);
    });

    it('makes a box from a drag in any direction, inside the picture', () => {
        expect(boxFromPoints({ x: 80, y: 60 }, { x: -5, y: 10 }, 100, 50)).toEqual({
            x: 0,
            y: 10,
            width: 80,
            height: 40,
        });
    });
});
