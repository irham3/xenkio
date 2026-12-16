import { describe, expect, it } from 'vitest';
import { groupPhotos, toCsv, type Photo } from './group';
import { fingerprint, similarity } from './hash';

const SIDE = 128;

/** A smooth made-up scene; `zoom` above 1 is the same scene cropped to its middle. */
function scene(seed: number, zoom = 1, brightness = 0) {
    const data = new Uint8Array(SIDE * SIDE);
    for (let y = 0; y < SIDE; y++)
        for (let x = 0; x < SIDE; x++) {
            const u = ((x - SIDE / 2) / zoom + SIDE / 2) / SIDE;
            const v = ((y - SIDE / 2) / zoom + SIDE / 2) / SIDE;
            data[y * SIDE + x] =
                128 + brightness + 50 * Math.sin(seed * 3 * u + v * 5) + 40 * Math.cos(seed * 7 * v - u * u * 9);
        }
    return fingerprint({ data, size: SIDE }, [120 + brightness, 120 + brightness, 120 + brightness]);
}

const photo = (id: number, width: number, print: Photo['print']): Photo => ({
    id,
    name: `${id}.jpg`,
    path: `a/${id}.jpg`,
    bytes: 1000,
    width,
    height: width,
    print,
});

describe('duplicate photos', () => {
    it('scores a brighter or cropped copy far above a different scene', () => {
        expect(similarity(scene(1), scene(1, 1, 8))).toBeGreaterThan(90);
        expect(similarity(scene(1), scene(1, 1.15))).toBeGreaterThan(85);
        expect(similarity(scene(1), scene(2))).toBeLessThan(75);
    });

    it('groups copies under the largest one and leaves singles out', () => {
        const photos = [photo(0, 100, scene(1, 1, 5)), photo(1, 400, scene(1)), photo(2, 400, scene(2))];
        const groups = groupPhotos(photos, 85);
        expect(groups.map((group) => group.map((p) => p.id))).toEqual([[1, 0]]);
        expect(toCsv(photos, groups, new Set([0]))).toContain('"a/0.jpg",1,remove,100x100,1000');
    });
});
