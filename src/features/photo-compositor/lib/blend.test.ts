import { describe, expect, it } from 'vitest';
import { applyHarmonized, blendSubject, cleanEdgeColours, edgeBlur, gaussian, membrane, noiseSigma } from './blend';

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
    it('darkens a bright subject on a dark scene, keeps it apart from the scene and leaves the area around it empty', async () => {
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
        const out = await blendSubject({
            width: w,
            height: h,
            background,
            subject,
            subjectHeight: 48,
            settings: { match: 1, edges: 0.5, wrap: 0.3, grain: 1, feather: 0.2 },
            seed: 1,
        });
        const centre = (32 * w + 32) * 4;
        expect(out[centre]).toBeLessThan(200);
        expect(out[centre]).toBeGreaterThan(100);
        expect(out[centre + 3]).toBe(255);
        expect(out[3]).toBe(0);
    });
});

describe('applyHarmonized', () => {
    it('applies the colour matrix and offset to the normalised pixel, weighted by attention', () => {
        const side = 2;
        const params = new Float32Array(12 * side * side);
        // Matrix zero, offset (0.2, 0.4, 0.6): every pixel becomes that colour.
        params.fill(0.2, 9 * 4, 10 * 4);
        params.fill(0.4, 10 * 4, 11 * 4);
        params.fill(0.6, 11 * 4, 12 * 4);
        const rgb = [Float32Array.of(1, 1), Float32Array.of(1, 1), Float32Array.of(1, 1)];
        const alpha = Float32Array.of(1, 0);
        applyHarmonized(rgb, alpha, 2, 1, { side, params, attention: new Float32Array(4).fill(0.5) }, 1);
        expect([rgb[0][0], rgb[1][0], rgb[2][0]].map((v) => +v.toFixed(3))).toEqual([0.6, 0.7, 0.8]);
        expect(rgb[0][1]).toBe(1);
    });
});

describe('blendSubject focus', () => {
    it('keeps a sharp subject sharp on a plain, untextured scene', async () => {
        const w = 64,
            h = 64;
        const background = new Uint8ClampedArray(w * h * 4);
        const subject = new Uint8ClampedArray(w * h * 4);
        for (let i = 0; i < w * h; i++) {
            const x = i % w,
                y = Math.floor(i / w);
            background.set([120, 100, 80, 255], i * 4);
            // A hard-striped subject: blurring it would pull the stripes toward grey.
            if (x >= 20 && x < 44 && y >= 8 && y < 60)
                subject.set(x % 2 ? [255, 255, 255, 255] : [0, 0, 0, 255], i * 4);
        }
        const out = await blendSubject({
            width: w,
            height: h,
            background,
            subject,
            subjectHeight: 52,
            settings: { match: 0, edges: 0, wrap: 0, grain: 1, feather: 0 },
            seed: 1,
        });
        const at = (x: number) => out[(30 * w + x) * 4];
        expect(Math.abs(at(31) - at(32))).toBeGreaterThan(200);
    });
});

describe('edgeBlur', () => {
    it('reads how blurred edges are, whatever their contrast', () => {
        const w = 64,
            h = 64;
        // Steps of different heights across the picture: sharp, then blurred by sigma 2.
        const steps = new Float32Array(w * h).map((_, i) =>
            (i % w) % 16 < 8 ? 0.2 : 0.2 + 0.1 * (1 + ((i % w) >> 4)),
        );
        const all = () => true;
        const sharp = edgeBlur(steps, w, h, all);
        const soft = edgeBlur(gaussian(steps, w, h, 2), w, h, all);
        expect(sharp).not.toBeNull();
        expect(sharp!).toBeLessThan(0.9);
        expect(soft!).toBeGreaterThan(1.5);
        expect(soft!).toBeLessThan(2.6);
        expect(edgeBlur(new Float32Array(w * h).fill(0.5), w, h, all)).toBeNull();
    });
});

describe('blendSubject soft edge', () => {
    it('softens the outline without repainting thin parts in the nearest solid colour', async () => {
        const w = 80,
            h = 120;
        const background = new Uint8ClampedArray(w * h * 4);
        const subject = new Uint8ClampedArray(w * h * 4);
        for (let i = 0; i < w * h; i++) {
            const x = i % w,
                y = Math.floor(i / w);
            background.set([90, 70, 55, 255], i * 4);
            // A wide blue body over a thin dark leg.
            if (y >= 10 && y < 60 && x >= 25 && x < 55) subject.set([40, 100, 180, 255], i * 4);
            if (y >= 60 && y < 110 && x >= 37 && x < 43) subject.set([30, 30, 30, 255], i * 4);
        }
        const out = await blendSubject({
            width: w,
            height: h,
            background,
            subject,
            subjectHeight: 100,
            settings: { match: 0, edges: 0, wrap: 0, grain: 0, feather: 1 },
            seed: 1,
        });
        const leg = (90 * w + 40) * 4;
        expect(out[leg + 2]).toBeLessThan(60);
        expect(out[leg + 3]).toBeLessThan(255);
        expect(out[(30 * w + 25) * 4 + 3]).toBeLessThan(200);
    });
});
