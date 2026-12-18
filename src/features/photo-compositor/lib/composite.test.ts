import { describe, expect, it } from 'vitest';
import { drawnSize, footOf, hitTest, labStats, matchColours, resize, type Placement } from './composite';

function solid(r: number, g: number, b: number, pixels = 64) {
    const data = new Uint8ClampedArray(pixels * 4);
    for (let i = 0; i < data.length; i += 4) data.set([r, g, b, 255], i);
    return data;
}

function gradient(from: number, to: number, tint: [number, number, number], pixels = 64) {
    const data = new Uint8ClampedArray(pixels * 4);
    for (let p = 0; p < pixels; p++) {
        const v = from + ((to - from) * p) / (pixels - 1);
        data.set([v * tint[0], v * tint[1], v * tint[2], 255], p * 4);
    }
    return data;
}

describe('matchColours', () => {
    const subject = gradient(40, 200, [1, 0.9, 0.8]);
    const background = gradient(90, 160, [0.7, 0.8, 1]);
    const from = labStats(subject, true);
    const to = labStats(background, false);

    it('leaves the pixels as they are at strength 0', () => {
        expect(matchColours(subject, from, to, 0)).toEqual(subject);
    });

    it('gives the subject part of the background light at full strength, not all its colours', () => {
        const matched = labStats(matchColours(subject, from, to, 1), true);
        for (let c = 0; c < 3; c++) {
            const before = Math.abs(from.mean[c] - to.mean[c]);
            const after = Math.abs(matched.mean[c] - to.mean[c]);
            expect(after).toBeLessThan(before);
            if (before > 4) expect(after).toBeGreaterThan(before * 0.3);
        }
    });

    it('keeps alpha and skips fully transparent pixels', () => {
        const data = solid(200, 30, 30, 4);
        data[3] = 0;
        data[7] = 128;
        const out = matchColours(data, labStats(data, true), labStats(solid(30, 30, 200), false), 1);
        expect([out[0], out[1], out[2], out[3]]).toEqual([200, 30, 30, 0]);
        expect(out[7]).toBe(128);
    });
});

describe('hitTest', () => {
    // A 100 × 200 box centred at (500, 500), turned 90 degrees and mirrored.
    const placement: Placement = { x: 500, y: 500, scale: 0.2, rotation: 90, flip: true };
    const size = { width: 100, height: 200 };

    it('finds the body inside the turned box', () => {
        // Turned 90 degrees, the box is 200 wide and 100 tall on screen.
        expect(hitTest({ x: 590, y: 500 }, placement, size, 10)).toBe('body');
        expect(hitTest({ x: 500, y: 590 }, placement, size, 10)).toBeNull();
    });

    it('finds the resize handle at the turned bottom-right corner', () => {
        // Local (50, 100) turned 90 degrees clockwise lands at (500 - 100, 500 + 50).
        expect(hitTest({ x: 402, y: 548 }, placement, size, 10)).toBe('handle');
    });
});

describe('resize', () => {
    it('keeps the foot in place on a turned subject', () => {
        const subject = { width: 300, height: 600 };
        const background = { width: 1600, height: 1000 };
        const placement: Placement = { x: 800, y: 600, scale: 0.5, rotation: 20, flip: false };
        const before = footOf(placement, drawnSize(subject, background, placement.scale));
        const next = resize(placement, subject, background, 0.8);
        const after = footOf(next, drawnSize(subject, background, 0.8));
        expect(next.scale).toBe(0.8);
        expect(after.x).toBeCloseTo(before.x, 6);
        expect(after.y).toBeCloseTo(before.y, 6);
    });
});
