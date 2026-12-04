import { describe, expect, it } from 'vitest';
import { MATRICES, simulatePixels, type ColorBlindnessType } from './simulate';

const run = (rgb: [number, number, number], type: ColorBlindnessType) => {
    const px = new Uint8ClampedArray([...rgb, 77]);
    simulatePixels(px, type);
    return Array.from(px);
};

describe('color blindness simulation', () => {
    it('keeps white and greys neutral and leaves alpha alone', () => {
        for (const type of Object.keys(MATRICES) as ColorBlindnessType[]) {
            const [r, g, b, a] = run([255, 255, 255], type);
            expect([r, g, b].every((c) => Math.abs(c - 255) <= 1)).toBe(true);
            expect(a).toBe(77);
            const [gr, gg, gb] = run([128, 128, 128], type);
            expect(Math.max(gr, gg, gb) - Math.min(gr, gg, gb)).toBeLessThanOrEqual(1);
        }
    });
    it('applies Machado matrices in linear light', () => {
        // Linear red (1,0,0) maps to the first column: (0.152286, 0.114503, 0) -> sRGB 109, 95, 0.
        expect(run([255, 0, 0], 'protanopia').slice(0, 3)).toEqual([109, 95, 0]);
        // Deuteranopia sends pure green to (0.860646, 0.672501, 0.04294) -> sRGB.
        expect(run([0, 255, 0], 'deuteranopia').slice(0, 3)).toEqual([239, 214, 58]);
    });
    it('achromatopsia is Rec. 709 luminance', () => {
        const [r, g, b] = run([255, 0, 0], 'achromatopsia');
        expect(r).toBe(g);
        expect(g).toBe(b);
        // linear luminance 0.2126 -> sRGB 127
        expect(r).toBe(127);
    });
});
