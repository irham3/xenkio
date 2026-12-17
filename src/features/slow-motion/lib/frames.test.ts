import { describe, expect, it } from 'vitest';
import { fromPlanar, isSceneCut, padTo32, toPlanar } from './frames';
import { formatRemaining, remainingMs } from './estimate';
import { maxSeconds, smoothProblem, workSize } from './limits';

const picture = (width: number, height: number, pixel: (x: number, y: number) => [number, number, number]) => {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) rgba.set([...pixel(x, y), 255], (y * width + x) * 4);
    }
    return rgba;
};

describe('model input and output', () => {
    it('pads to 32 and gives the same picture back after cropping', () => {
        expect(padTo32(720)).toBe(736);
        expect(padTo32(64)).toBe(64);
        const rgba = picture(5, 3, (x, y) => [x * 40, y * 80, 7]);
        const planar = toPlanar(rgba, 5, 3, 32, 32);
        expect(planar).toHaveLength(3 * 32 * 32);
        // The padding repeats the edge.
        expect(planar[31]).toBe(planar[4]);
        expect(Array.from(fromPlanar(planar, 32, 32, 5, 3))).toEqual(Array.from(rgba));
    });
});

describe('isSceneCut', () => {
    const shade = (v: number) => picture(64, 64, () => [v, v, v]);
    it('is false for a small change and true for another shot', () => {
        expect(isSceneCut(shade(100), shade(112))).toBe(false);
        expect(isSceneCut(shade(20), shade(230))).toBe(true);
    });
});

describe('limits', () => {
    it('shrinks only what is over the backend limit and keeps sides even', () => {
        expect(workSize(1920, 1080, 'gpu')).toEqual({ width: 1280, height: 720, scaled: true });
        expect(workSize(1280, 720, 'gpu').scaled).toBe(false);
        expect(workSize(1920, 1080, 'cpu')).toEqual({ width: 640, height: 360, scaled: true });
        expect(workSize(1001, 563, 'gpu')).toEqual({ width: 1002, height: 564, scaled: false });
    });

    it('allows fewer seconds as the frame rate rises', () => {
        expect(maxSeconds(30, 'gpu')).toBe(20);
        expect(maxSeconds(60, 'gpu')).toBe(10);
        expect(maxSeconds(30, 'cpu')).toBe(3);
    });

    it('refuses smoothing a clip that is already near 60', () => {
        expect(smoothProblem(59.94, { kind: 'smooth', fps: 60 })).toMatch(/already/);
        expect(smoothProblem(30, { kind: 'smooth', fps: 60 })).toBeNull();
        expect(smoothProblem(60, { kind: 'slow', factor: 2 })).toBeNull();
    });
});

describe('time left', () => {
    it('says nothing until the work has settled, then extrapolates', () => {
        expect(remainingMs(0.01, 10_000)).toBeNull();
        expect(remainingMs(0.5, 1_000)).toBeNull();
        expect(remainingMs(0.25, 10_000)).toBe(30_000);
        expect(remainingMs(1, 10_000)).toBeNull();
    });

    it('rounds into a hedged phrase', () => {
        expect(formatRemaining(20_000)).toBe('under a minute');
        expect(formatRemaining(130_000)).toBe('about 2 min');
        expect(formatRemaining(3_900_000)).toBe('about 1 h 5 min');
    });
});
