import { describe, expect, it } from 'vitest';
import { enhance } from './enhance';
import { detectCorners, homography, project, type Quad, type Raster } from './geometry';

const page: Quad = [
    { x: 80, y: 30 },
    { x: 250, y: 70 },
    { x: 220, y: 270 },
    { x: 40, y: 230 },
];

function raster(width: number, height: number, shade: (x: number, y: number) => number): Raster {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
            const value = shade(x, y);
            data.set([value, value, value, 255], (y * width + x) * 4);
        }
    return { data, width, height };
}

const inside = (x: number, y: number) =>
    page.every((a, i) => {
        const b = page[(i + 1) % 4];
        return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0;
    });

describe('document scanner', () => {
    it('finds the corners of a tilted page', () => {
        const found = detectCorners(raster(300, 300, (x, y) => (inside(x, y) ? 220 : 60)));
        found?.forEach((corner, i) => expect(Math.hypot(corner.x - page[i].x, corner.y - page[i].y)).toBeLessThan(4));
        expect(found).not.toBeNull();
    });

    it('finds nothing in an even picture', () => {
        expect(detectCorners(raster(100, 100, () => 128))).toBeNull();
    });

    it('maps the flat page onto the four corners', () => {
        const matrix = homography(100, 200, page);
        const corner = project(matrix, 100, 200);
        expect(corner.x).toBeCloseTo(page[2].x, 6);
        expect(corner.y).toBeCloseTo(page[2].y, 6);
    });

    it('turns shaded paper white and keeps the ink black', () => {
        // Light falling off to the right, with a dark stripe of text on every tenth row
        const image = raster(200, 100, (x, y) => (y % 10 < 2 ? 30 : 230 - x / 2));
        enhance(image, 'bw');
        const pixel = (x: number, y: number) => image.data[(y * 200 + x) * 4];
        expect([pixel(5, 5), pixel(195, 5), pixel(100, 1)]).toEqual([255, 255, 0]);
    });
});
