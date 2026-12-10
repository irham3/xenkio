import { describe, expect, it } from 'vitest';
import { COVER, destroyRegions, type Pixels } from './redact';

/** A white picture with `ink` drawn inside the box at 10,10 (40 × 20). */
function picture(ink: (x: number, y: number) => number): Pixels {
    const data = new Uint8ClampedArray(60 * 40 * 4).fill(255);
    for (let y = 10; y < 30; y++) {
        for (let x = 10; x < 50; x++) data.fill(ink(x, y), (y * 60 + x) * 4, (y * 60 + x) * 4 + 3);
    }
    return { data, width: 60, height: 40 };
}

const box = { x: 10, y: 10, width: 40, height: 20 };

describe('destroyRegions', () => {
    it.each(['blur', 'solid'] as const)('%s leaves nothing that depends on what was covered', (style) => {
        const a = picture((x) => (x % 3 ? 0 : 200));
        const b = picture((x, y) => (y % 2 ? 90 : 255));
        destroyRegions(a, [box], style);
        destroyRegions(b, [box], style);
        expect(a.data).toEqual(b.data);
    });

    it('never takes colour from a neighbouring box', () => {
        const a = picture((x) => (x < 30 ? 0 : 10));
        const b = picture((x) => (x < 30 ? 240 : 10));
        // The right box samples beside itself, where the left box has not been painted yet.
        const right = { x: 30, y: 10, width: 20, height: 20 };
        const left = { x: 10, y: 10, width: 20, height: 20 };
        destroyRegions(a, [right, left], 'blur');
        destroyRegions(b, [right, left], 'blur');
        expect(a.data).toEqual(b.data);
    });

    it('stays inside the box', () => {
        const image = picture(() => 0);
        destroyRegions(image, [box], 'solid');
        expect([...image.data.slice((10 * 60 + 10) * 4, (10 * 60 + 10) * 4 + 3)]).toEqual(COVER);
        expect(image.data[(9 * 60 + 10) * 4]).toBe(255);
        expect(image.data[(10 * 60 + 50) * 4]).toBe(255);
    });
});
