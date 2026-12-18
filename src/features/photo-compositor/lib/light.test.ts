import { describe, expect, it } from 'vitest';
import { estimateLight } from './light';

const W = 40,
    H = 40;

function scene(paint: (x: number, y: number) => number) {
    const data = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
            const v = paint(x, y);
            data.set([v, v, v, 255], (y * W + x) * 4);
        }
    return data;
}

describe('estimateLight', () => {
    it('casts the shadow away from a hard light on the left', () => {
        // Sunlit on the left, deep shade on the right; the sky and ground are equally bright.
        const light = estimateLight(
            scene((x) => (x < W / 3 ? 240 : 40)),
            W,
            H,
        );
        expect(light.angle).toBeGreaterThan(20);
        expect(light.angle).toBeLessThanOrEqual(90);
        expect(light.softness).toBeLessThan(0.5);
    });

    it('turns the shadow toward the camera when the light is ahead', () => {
        // A bright sky over dark ground, sun a little to the right.
        const light = estimateLight(
            scene((x, y) => (y < H / 2 ? (x > (3 * W) / 4 ? 255 : 200) : 30)),
            W,
            H,
        );
        expect(light.angle).toBeGreaterThan(180);
        expect(light.angle).toBeLessThan(270);
    });

    it('keeps the shadow faint and soft in flat light', () => {
        const light = estimateLight(
            scene((x, y) => 120 + ((x + y) % 3)),
            W,
            H,
        );
        expect(light.softness).toBeGreaterThan(0.9);
        expect(light.strength).toBeLessThan(0.4);
    });
});
