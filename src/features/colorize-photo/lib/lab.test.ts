import { describe, expect, it } from 'vitest';
import { addColour, greyInput } from './lab';

const pixel = (r: number, g: number, b: number, a = 255) => Uint8ClampedArray.of(r, g, b, a);

describe('colour in Lab', () => {
    it('gives the model a grey that keeps the lightness', () => {
        // Pure red has the lightness of sRGB grey 127.
        const input = greyInput(pixel(255, 0, 0));
        expect(Array.from(input, (v) => Math.round(v * 255))).toEqual([127, 127, 127]);
    });

    it('puts a colour back onto the lightness of the original', () => {
        // The Lab colour of pure red (D65) on a grey of the same lightness.
        const ab = Float32Array.of(80.09, 67.2);
        const out = addColour(pixel(127, 127, 127, 200), 1, 1, { ab, side: 1 }, 1);
        expect(Math.abs(out[0] - 255)).toBeLessThanOrEqual(2);
        expect(out[1]).toBeLessThanOrEqual(2);
        expect(out[2]).toBeLessThanOrEqual(2);
        expect(out[3]).toBe(200);
    });

    it('leaves the grey picture at strength 0', () => {
        const ab = Float32Array.of(40, -30);
        expect(Array.from(addColour(pixel(90, 90, 90), 1, 1, { ab, side: 1 }, 0))).toEqual([90, 90, 90, 255]);
    });
});
