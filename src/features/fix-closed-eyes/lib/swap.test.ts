import { describe, expect, it } from 'vitest';
import { warp } from '@/lib/face-landmarks/warp';
import { fitAffine } from './swap';

describe('face swap maths', () => {
    it('finds the affine map between two sets of points', () => {
        const map = (x: number, y: number) => ({ x: 1.2 * x - 0.3 * y + 5, y: 0.2 * x + 0.9 * y - 7 });
        const from = [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
            { x: 0, y: 10 },
            { x: 7, y: 3 },
        ];
        const [a, b, c, d, e, f] = fitAffine(
            from,
            from.map(({ x, y }) => map(x, y)),
        );
        [a, b, c, d, e, f].forEach((value, index) => expect(value).toBeCloseTo([1.2, -0.3, 5, 0.2, 0.9, -7][index], 6));
    });

    it('moves the pixel at a control point to where the control says', () => {
        const width = 40;
        const height = 40;
        const data = new Uint8ClampedArray(width * height * 4);
        for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data[(y * width + x) * 4] = y * 6;
        const source = { width, height, data };
        const target = { width, height, data: new Uint8ClampedArray(data) };
        // Lift the row at y = 20 up by 3 pixels: the output at y = 17 should show what was at y = 20.
        warp(source, target, [{ x: 20, y: 20, dx: 0, dy: -3, sigma: 4 }]);
        expect(target.data[(17 * width + 20) * 4]).toBeCloseTo(20 * 6, -1);
        // Far away, nothing moves.
        expect(target.data[(2 * width + 2) * 4]).toBe(2 * 6);
    });
});
