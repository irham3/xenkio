import { describe, expect, it } from 'vitest';
import { composite, cropFor, expand, featherAlpha, groupStrokes, stripAlpha, strips, strokeBounds } from './region';

describe('crop', () => {
    it('keeps a small mark at the model size and inside the picture', () => {
        expect(cropFor({ x: 5, y: 900, width: 40, height: 40 }, 2000, 1000)).toEqual({
            x: 0,
            y: 488,
            width: 512,
            height: 512,
        });
    });
    it('takes twice a big mark and shrinks to a narrow picture', () => {
        expect(cropFor({ x: 800, y: 0, width: 600, height: 300 }, 3000, 400)).toEqual({
            x: 500,
            y: 0,
            width: 1200,
            height: 400,
        });
    });
    it('bounds a stroke inside the picture', () => {
        expect(
            strokeBounds(
                {
                    points: [
                        { x: 2, y: 50 },
                        { x: 30, y: 60 },
                    ],
                    radius: 5,
                },
                100,
                62,
            ),
        ).toEqual({
            x: 0,
            y: 45,
            width: 35,
            height: 17,
        });
    });
    it('groups strokes that are close and keeps far ones apart', () => {
        const box = (x: number) => ({ x, y: 0, width: 10, height: 10 });
        expect(groupStrokes([box(0), box(1000), box(60)], 100).map((g) => g.strokes)).toEqual([[0, 2], [1]]);
    });
});

describe('composite', () => {
    const width = 20;
    const paint = new Uint8Array(width * width);
    for (let y = 8; y < 12; y++) for (let x = 8; x < 12; x++) paint[y * width + x] = 1;
    const alpha = featherAlpha(paint, width, width, 2);

    it('replaces painted pixels fully, fades outside and leaves the rest identical', () => {
        const pixels = new Uint8ClampedArray(width * width * 4).fill(100);
        composite(pixels, new Uint8ClampedArray(pixels.length).fill(200), alpha);
        const at = (x: number, y: number) => Array.from(pixels.slice((y * width + x) * 4, (y * width + x) * 4 + 4));
        expect(at(8, 8)).toEqual([200, 200, 200, 100]);
        expect(at(6, 9)[0]).toBeGreaterThan(100);
        expect(at(6, 9)[0]).toBeLessThan(200);
        expect(at(3, 9)).toEqual([100, 100, 100, 100]);
    });
});

describe('strips', () => {
    it('give the same soft edge as doing the whole box at once', () => {
        const size = 40;
        const paint = Uint8Array.from({ length: size * size }, (_, p) => ((p * 7919) % 31 === 0 ? 1 : 0));
        const radius = 3;
        const whole = featherAlpha(paint, size, size, radius);
        const joined = strips({ x: 0, y: 0, width: size, height: size }, size * 7).flatMap((strip) => {
            const padded = expand(strip, 2 * radius, size, size);
            const part = paint.slice(padded.y * size, (padded.y + padded.height) * size);
            return Array.from(stripAlpha(part, padded, strip, radius));
        });
        expect(joined).toEqual(Array.from(whole));
    });
});
