import { describe, expect, it } from 'vitest';
import { subjectFrame } from './layers';

describe('subjectFrame', () => {
    it('trims a small subject out of its full-size cut-out', () => {
        const width = 100,
            height = 100;
        const data = new Uint8ClampedArray(width * height * 4);
        // A solid block from x 40-49, y 20-79: a person a fifth of the photo's width.
        for (let y = 20; y < 80; y++) for (let x = 40; x < 50; x++) data[(y * width + x) * 4 + 3] = 255;
        const frame = subjectFrame({ data, width, height } as ImageData);
        expect(frame.height).toBeCloseTo(0.6 + 0.018, 2);
        expect(frame.width).toBeCloseTo(0.1 + 0.018, 2);
        expect(frame.y).toBeCloseTo(0.2 - 0.009, 2);
    });
});
