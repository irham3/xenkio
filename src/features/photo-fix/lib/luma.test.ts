import { describe, expect, it } from 'vitest';
import { onBrightness } from './luma';

/** A 2 × 1 planar RGB tile: a pure red pixel and a mid grey one. */
const tile = Float32Array.of(1, 0.5, 0, 0.5, 0, 0.5);

describe('onBrightness', () => {
    it('hands the model only grey, however saturated the picture is', async () => {
        const calls: Float32Array[] = [];
        await onBrightness(async (grey) => {
            calls.push(grey);
            return grey;
        })(tile);
        const [seen] = calls;
        for (let i = 0; i < 2; i++) expect(seen[i]).toBeCloseTo(seen[2 + i]);
        for (let i = 0; i < 2; i++) expect(seen[i]).toBeCloseTo(seen[4 + i]);
        expect(seen[0]).toBeCloseTo(0.2126);
    });

    it('returns the original when the model changes nothing', async () => {
        const out = await onBrightness(async (grey) => grey)(tile);
        out.forEach((value, i) => expect(value).toBeCloseTo(tile[i]));
    });

    it('adds the model brightness change to each channel and keeps the colour', async () => {
        const out = await onBrightness(async (grey) => grey.map((v) => v + 0.1))(tile);
        out.forEach((value, i) => expect(value).toBeCloseTo(tile[i] + 0.1));
    });
});
