import { describe, expect, it } from 'vitest';
import { areaTaps, mirror, planAxis } from './tiles';
import { upscalePixels, type RunTile, type TileOptions } from './upscale';

const MODEL_SCALE = 4;

/** A stand-in for the network: nearest-neighbour ×4, plus `offset` so tiles can be told apart. */
const nearest =
    (offset: (call: number) => number = () => 0): RunTile =>
    async (input, w, h) => {
        const call = calls++;
        const W = w * MODEL_SCALE;
        const H = h * MODEL_SCALE;
        const out = new Float32Array(3 * W * H);
        for (let c = 0; c < 3; c++)
            for (let y = 0; y < H; y++)
                for (let x = 0; x < W; x++) {
                    const v = input[c * w * h + Math.floor(y / MODEL_SCALE) * w + Math.floor(x / MODEL_SCALE)];
                    out[c * W * H + y * W + x] = v + offset(call);
                }
        return out;
    };
let calls = 0;

function randomImage(width: number, height: number, seed = 7) {
    let s = seed;
    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < pixels.length; i++) {
        s = (s * 1103515245 + 12345) & 0x7fffffff;
        pixels[i] = i % 4 === 3 ? 255 : s % 256;
    }
    return pixels;
}

/** Area-resampled nearest ×4 of the whole picture at once: what tiling must reproduce. */
function reference(pixels: Uint8ClampedArray, width: number, height: number, outW: number, outH: number) {
    const xt = areaTaps(0, outW, outW / width, 0, MODEL_SCALE);
    const yt = areaTaps(0, outH, outH / height, 0, MODEL_SCALE);
    const out = new Float32Array(outW * outH * 3);
    for (let y = 0; y < outH; y++)
        for (let x = 0; x < outW; x++)
            for (let c = 0; c < 3; c++) {
                let v = 0;
                for (const [ry, wy] of yt[y])
                    for (const [rx, wx] of xt[x]) {
                        const sy = Math.floor(ry / MODEL_SCALE);
                        const sx = Math.floor(rx / MODEL_SCALE);
                        v += (pixels[(sy * width + sx) * 4 + c] / 255) * wy * wx;
                    }
                out[(y * outW + x) * 3 + c] = v * 255;
            }
    return out;
}

const options: TileOptions = { window: 48, margin: 6, blend: 6, fixed: false, modelScale: MODEL_SCALE };

describe('mirror', () => {
    it('reflects, repeating the edge pixel', () => {
        expect([-2, -1, 0, 4, 5, 6].map((i) => mirror(i, 5))).toEqual([1, 0, 0, 4, 4, 3]);
        expect(mirror(-6, 5)).toBe(4);
        expect(mirror(-3, 1)).toBe(0);
    });
});

describe('planAxis', () => {
    it('uses one window when the axis fits', () => {
        expect(planAxis(30, 48, 6, 6).tiles).toEqual([{ start: -6, size: 42 }]);
        expect(planAxis(30, 48, 6, 6, true).tiles).toEqual([{ start: -6, size: 48 }]);
    });

    it('covers the axis with fixed windows that overlap by margins plus blend', () => {
        for (const length of [37, 100, 257, 1001]) {
            const { tiles } = planAxis(length, 48, 6, 6, true);
            expect(tiles[0].start).toBe(-6);
            expect(tiles.at(-1)!.start + 48).toBe(length + 6);
            for (let i = 1; i < tiles.length; i++) {
                expect(tiles[i].size).toBe(48);
                const overlap = tiles[i - 1].start + 48 - tiles[i].start;
                expect(overlap).toBeGreaterThanOrEqual(2 * 6 + 6);
            }
        }
    });
});

describe('areaTaps', () => {
    it('takes one model pixel at ×4 and averages two at ×2', () => {
        expect(areaTaps(0, 2, 4, 0, 4)).toEqual([[[0, 1]], [[1, 1]]]);
        expect(areaTaps(3, 1, 2, 1, 4)).toEqual([
            [
                [2, 0.5],
                [3, 0.5],
            ],
        ]);
    });

    it('sums to one at a fractional scale', () => {
        for (const row of areaTaps(5, 40, 2.37, -3, 4)) {
            expect(row.reduce((sum, [, w]) => sum + w, 0)).toBeCloseTo(1, 9);
        }
    });
});

describe('upscalePixels', () => {
    it.each([
        [4, false],
        [2, false],
        [2.6, false],
        [4, true],
    ])('matches the whole-picture result at ×%s (fixed windows: %s)', async (scale, fixed) => {
        const width = 131;
        const height = 77;
        const pixels = randomImage(width, height);
        const out = await upscalePixels({ pixels, width, height, scale }, { ...options, fixed }, nearest());
        const expected = reference(pixels, width, height, out.width, out.height);
        let worst = 0;
        for (let p = 0; p < out.width * out.height; p++) {
            for (let c = 0; c < 3; c++) worst = Math.max(worst, Math.abs(out.data[p * 4 + c] - expected[p * 3 + c]));
            expect(out.data[p * 4 + 3]).toBe(255);
        }
        expect(worst).toBeLessThanOrEqual(1);
    });

    it('leaves a picture unchanged when a same-size model returns what it was given', async () => {
        const width = 131;
        const height = 77;
        const pixels = randomImage(width, height);
        const out = await upscalePixels(
            { pixels, width, height, scale: 1 },
            { window: 48, margin: 6, blend: 6, fixed: true, modelScale: 1 },
            async (input) => input,
        );
        expect(out.width).toBe(width);
        expect(out.height).toBe(height);
        expect(Array.from(out.data)).toEqual(Array.from(pixels));
    });

    it('fades between tiles instead of leaving a seam', async () => {
        const width = 200;
        const pixels = new Uint8ClampedArray(width * 4 * 4).fill(0);
        calls = 0;
        // Every second tile comes out 40 levels brighter, as if the network disagreed across the edge.
        const out = await upscalePixels(
            { pixels, width, height: 4, scale: 4 },
            options,
            nearest((call) => (call % 2) * (40 / 255)),
        );
        let biggestStep = 0;
        for (let x = 1; x < out.width; x++)
            biggestStep = Math.max(biggestStep, Math.abs(out.data[x * 4] - out.data[(x - 1) * 4]));
        // A 40-level jump spread over at least blend × 4 = 24 output pixels.
        expect(biggestStep).toBeLessThanOrEqual(Math.ceil(40 / 24) + 1);
    });

    it('keeps transparency, scaled bilinearly', async () => {
        const pixels = randomImage(20, 10);
        for (let i = 3; i < pixels.length; i += 4) pixels[i] = 0;
        const out = await upscalePixels({ pixels, width: 20, height: 10, scale: 2 }, options, nearest());
        expect(out.data[3]).toBe(0);
    });

    it('stops between tiles when cancelled', async () => {
        let seen = 0;
        const run = upscalePixels(
            { pixels: randomImage(300, 300), width: 300, height: 300, scale: 2 },
            options,
            nearest(),
            {
                checkCancel: () => {
                    if (seen >= 2) throw new DOMException('Cancelled', 'AbortError');
                },
                onTile: () => seen++,
            },
        );
        await expect(run).rejects.toThrow('Cancelled');
        expect(seen).toBe(2);
    });
});
