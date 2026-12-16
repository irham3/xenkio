import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, flatten, pathCount, traceOptions } from './options';

const vtracer: typeof import('@visioncortex/vtracer') = createRequire(import.meta.url)('@visioncortex/vtracer');
const SIZE = 64;

/** A red disc on a see-through background. */
function disc() {
    const pixels = new Uint8Array(SIZE * SIZE * 4);
    for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++)
            if ((x - 32) ** 2 + (y - 32) ** 2 < 400) pixels.set([200, 0, 0, 255], (y * SIZE + x) * 4);
    return pixels;
}

describe('image to SVG settings', () => {
    it('traces the shape in its colour and leaves the background out', () => {
        const svg = vtracer.convertPixels(disc(), SIZE, SIZE, traceOptions(DEFAULT_SETTINGS));
        expect(pathCount(svg)).toBe(1);
        expect(svg).toContain('#C80000');
    });

    it('treats see-through pixels as white in black and white', () => {
        const pixels = disc();
        flatten(pixels);
        const svg = vtracer.convertPixels(pixels, SIZE, SIZE, traceOptions({ ...DEFAULT_SETTINGS, mode: 'bw' }));
        expect(pathCount(svg)).toBe(1);
        // The outline starts on the disc, not in the corner of the picture
        expect(svg).not.toContain('d="M0,0');
    });
});
