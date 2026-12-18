import { describe, expect, it } from 'vitest';
import { blendSubject, cleanEdgeColours, gaussian, membrane, noiseSigma } from './blend';

describe('cleanEdgeColours', () => {
    it('replaces the old background in half-transparent edge pixels with the solid colour', () => {
        // A red strip whose soft edge still carries green from the photo it was cut from.
        const w = 8,
            h = 1;
        const alpha = Float32Array.from([1, 1, 1, 1, 0.5, 0.2, 0, 0]);
        const red = Float32Array.from([1, 1, 1, 1, 0.5, 0.2, 0, 0]);
        const green = Float32Array.from([0, 0, 0, 0, 0.5, 0.8, 1, 1]);
        const [r, g] = cleanEdgeColours([red, green], alpha, w, h);
        expect(r[4]).toBeCloseTo(1, 2);
        expect(g[5]).toBeCloseTo(0, 2);
        expect(r[0]).toBe(1);
    });
});

describe('noiseSigma', () => {
    it('reads the grain of a noisy flat area, and ignores a hard edge', () => {
        const w = 96,
            h = 96;
        let seed = 7;
        const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
        const plane = new Float32Array(w * h);
        for (let i = 0; i < plane.length; i++) {
            const gauss = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
            plane[i] = (i % w < w / 2 ? 0.3 : 0.7) + 0.03 * gauss;
        }
        expect(noiseSigma(plane, w, h, () => true)).toBeCloseTo(0.03, 2);
        expect(noiseSigma(gaussian(plane, w, h, 2), w, h, () => true)!).toBeLessThan(0.01);
    });
});

describe('membrane', () => {
    it('holds the edge values and is smooth in between', () => {
        const w = 40,
            h = 40;
        const step = new Float32Array(w * h);
        const fixed = new Uint8Array(w * h);
        // Left column fixed at 0, right column at 1: the solution ramps across.
        for (let y = 0; y < h; y++) {
            fixed[y * w] = 1;
            fixed[y * w + w - 1] = 1;
            step[y * w + w - 1] = 1;
        }
        const field = membrane(step, fixed, w, h);
        expect(field[20 * w]).toBeCloseTo(0, 2);
        expect(field[20 * w + w - 1]).toBeCloseTo(1, 2);
        expect(field[20 * w + 20]).toBeGreaterThan(0.4);
        expect(field[20 * w + 20]).toBeLessThan(0.6);
    });
});

describe('blendSubject', () => {
    it('moves a bright subject toward a dark scene and leaves the area around it empty', () => {
        const w = 64,
            h = 64;
        const background = new Uint8ClampedArray(w * h * 4);
        const subject = new Uint8ClampedArray(w * h * 4);
        for (let i = 0; i < w * h; i++) {
            const x = i % w,
                y = Math.floor(i / w);
            background.set([40 + (x % 3), 45, 60, 255], i * 4);
            if (x >= 24 && x < 40 && y >= 8 && y < 56) subject.set([230, 220 - (y % 5), 210, 255], i * 4);
        }
        const out = blendSubject({
            width: w,
            height: h,
            background,
            subject,
            subjectHeight: 48,
            settings: { match: 1, edges: 0.5, wrap: 0.3, grain: 1 },
            seed: 1,
        });
        const centre = (32 * w + 32) * 4;
        expect(out[centre]).toBeLessThan(150);
        expect(out[centre + 3]).toBe(255);
        expect(out[3]).toBe(0);
    });
});
