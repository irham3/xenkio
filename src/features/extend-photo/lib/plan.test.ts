import { describe, expect, it } from 'vitest';
import {
    drawnSides,
    extend,
    hasBackdrop,
    holesWithin,
    mirrored,
    nextWindow,
    reflect,
    sidesForRatio,
    stretchEdges,
    workScale,
} from './plan';

describe('sidesForRatio', () => {
    it('widens a square to 16:9 around the middle', () => {
        expect(sidesForRatio(900, 900, 16 / 9, 0.5)).toEqual({ left: 350, right: 350, top: 0, bottom: 0 });
    });

    it('grows a landscape picture downwards only when anchored at the top', () => {
        expect(sidesForRatio(1600, 900, 1, 0)).toEqual({ left: 0, right: 0, top: 0, bottom: 700 });
    });
});

it('works on at least a model-sized square and at most the long side it aims for', () => {
    expect(workScale(4000, 3000, 1024)).toBeCloseTo(1024 / 4000);
    expect(workScale(3000, 600, 1024)).toBeCloseTo(512 / 600);
});

it('only fills pixels within reach of the picture', () => {
    const known = new Uint8Array(16 * 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 4; x++) known[y * 16 + x] = 1;
    const holes = holesWithin(known, 16, 5);
    expect(holes[0]).toBe(0);
    expect(holes[8]).toBe(1);
    expect(holes[12]).toBe(0);
});

it('fills a canvas wider than one square completely, starting next to the picture', async () => {
    const width = 40;
    const height = 16;
    const known = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) for (let x = 4; x < 36; x++) known[y * width + x] = 1;
    // Across the left edge, so the new strip lies between the picture and its mirror image.
    const view = mirrored(known, width, height, 8);
    expect(nextWindow(view.known, view.realUnknown, view.width, view.height, 16, 4)?.x).toBe(0);
    const pixels = new Uint8ClampedArray(width * height * 4);
    let calls = 0;
    await extend(
        pixels,
        known,
        width,
        height,
        async (image) => {
            calls++;
            return image.map(() => 200);
        },
        () => {},
        16,
    );
    expect(known.every((k) => k === 1)).toBe(true);
    expect(pixels[0]).toBe(200);
    expect(calls).toBeLessThan(10);
});

it('starts empty pixels from the nearest edge of the picture', () => {
    const pixels = new Uint8ClampedArray(4 * 4 * 4);
    pixels.fill(90, (1 * 4 + 1) * 4, (1 * 4 + 3) * 4);
    stretchEdges(pixels, 4, 4, { x: 1, y: 1, right: 3, bottom: 2 });
    expect(pixels[0]).toBe(90);
    expect(pixels[(3 * 4 + 3) * 4]).toBe(90);
});

it('mirrors coordinates about the edges', () => {
    expect([reflect(-1, 5), reflect(5, 5), reflect(2, 5)]).toEqual([0, 4, 2]);
});

it('draws a large extension only part of the way, keeping its shape', () => {
    const sides = { left: 0, right: 0, top: 1000, bottom: 1000 };
    const drawn = drawnSides(1200, 800, sides);
    expect((800 + drawn.top + drawn.bottom) / 800).toBeLessThanOrEqual(1.6);
    expect(drawn.top).toBeGreaterThan(200);
    expect(drawn.top).toBe(drawn.bottom);
    expect(hasBackdrop(sides, drawn)).toBe(true);
    const small = { left: 100, right: 100, top: 0, bottom: 0 };
    expect(drawnSides(1200, 800, small)).toEqual(small);
    expect(hasBackdrop(small, small)).toBe(false);
});
