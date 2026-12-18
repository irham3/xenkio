import { describe, expect, it } from 'vitest';
import { MESH } from '@/lib/face-landmarks/mesh';
import { faceSquare, photoToSquare, sourceEyeRatio, squareToPhoto } from './crop';

/** A face drawn as a circle with eyes and lips, turned by `turn` radians about (300, 200). */
function face(turn: number, lidGap: number): Float32Array {
    const points = new Float32Array(478 * 2);
    const place = (index: number, x: number, y: number) => {
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        points[index * 2] = 300 + x * cos - y * sin;
        points[index * 2 + 1] = 200 + x * sin + y * cos;
    };
    MESH.faceOval.forEach((index, at) => {
        const angle = (at / MESH.faceOval.length) * 2 * Math.PI;
        place(index, 50 * Math.sin(angle), -60 * Math.cos(angle));
    });
    for (const [side, inner, outer, top, bottom] of [
        [-1, 133, 33, 159, 145],
        [1, 362, 263, 386, 374],
    ]) {
        place(inner, side * 8, -10);
        place(outer, side * 28, -10);
        place(top, side * 18, -10 - lidGap * 10);
        place(bottom, side * 18, -10 + lidGap * 10);
    }
    place(13, 0, 30);
    place(14, 0, 32);
    return points;
}

describe('LivePortrait face square', () => {
    it('follows a turned face and maps back to the photo', () => {
        const square = faceSquare(face(0.5, 0.3));
        expect(Math.atan2(square.across.y, square.across.x)).toBeCloseTo(0.5, 5);
        const [a, b, c, d, e, f] = photoToSquare(square, 256);
        const [A, B, C, D, E, F] = squareToPhoto(square, 256);
        const x = A * 40 + C * 90 + E;
        const y = B * 40 + D * 90 + F;
        expect(a * x + c * y + e).toBeCloseTo(40, 6);
        expect(b * x + d * y + f).toBeCloseTo(90, 6);
    });

    it('reads a shut eye as shut on LivePortrait’s scale', () => {
        expect(sourceEyeRatio(face(0, 0.05))).toBe(0);
        expect(sourceEyeRatio(face(0, 0.4))).toBeCloseTo(1.667 * (0.4 - 0.125), 3);
    });
});
