import { describe, expect, it } from 'vitest';
import { addColour, faintLimits, greyInput, type Colours } from './lab';

const pixel = (r: number, g: number, b: number, a = 255) => Uint8ClampedArray.of(r, g, b, a);
/** One guessed a and b on a textured spot, tamed as the Quick model is. */
const guess = (a: number, b: number): Colours => ({
    ab: Float32Array.of(a, b),
    faint: Float32Array.of(12),
    taming: { scale: 0.6, most: 35, faint: 12 },
    side: 1,
});
const spread = ([r, g, b]: Uint8ClampedArray) => Math.max(r, g, b) - Math.min(r, g, b);

describe('colour in Lab', () => {
    it('gives the model a grey that keeps the lightness', () => {
        // Pure red has the lightness of sRGB grey 127.
        const input = greyInput(pixel(255, 0, 0));
        expect(Array.from(input, (v) => Math.round(v * 255))).toEqual([127, 127, 127]);
    });

    it('puts a gentle colour back onto the lightness of the original', () => {
        // A skin guess on a light grey: kept, and transparency with it.
        const out = addColour(pixel(200, 200, 200, 200), 1, 1, guess(16, 24), 1);
        expect(out[0] - out[2]).toBeGreaterThan(10);
        expect(out[3]).toBe(200);
    });

    it('keeps a dark area close to grey however bold the guess', () => {
        // The purple the model painted on a black headscarf.
        expect(spread(addColour(pixel(50, 50, 50), 1, 1, guess(30, -31), 1))).toBeLessThanOrEqual(4);
    });

    it('drops the faint tint the model leaves on a plain grey backdrop', () => {
        expect(spread(addColour(pixel(150, 150, 150), 1, 1, guess(9, -3), 1))).toBeLessThanOrEqual(3);
    });

    it('keeps more of a model that does not overstate colour', () => {
        const quick = addColour(pixel(150, 150, 150), 1, 1, guess(-10, -40), 1);
        const artistic = addColour(
            pixel(150, 150, 150),
            1,
            1,
            { ...guess(-10, -40), taming: { scale: 1, most: 50, faint: 8 } },
            1,
        );
        expect(spread(artistic)).toBeGreaterThan(spread(quick) + 10);
    });

    it('lets less faint colour through on a plain area than on a textured one', () => {
        const plain = new Uint8ClampedArray(4 * 9).fill(128);
        const stripes = plain.map((v, i) => (i % 4 === 3 ? 255 : Math.floor(i / 4) % 2 ? 40 : 220));
        expect(faintLimits(plain, 3, 12)[4]).toBeCloseTo(26);
        expect(faintLimits(stripes, 3, 12)[4]).toBeCloseTo(12);
    });

    it('leaves the grey picture at strength 0', () => {
        expect(Array.from(addColour(pixel(90, 90, 90), 1, 1, guess(40, -30), 0))).toEqual([90, 90, 90, 255]);
    });
});
