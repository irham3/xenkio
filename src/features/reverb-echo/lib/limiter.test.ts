import { describe, expect, it } from 'vitest';
import { limitPeaks } from './limiter';

describe('limitPeaks', () => {
    it('holds a peak under the ceiling and leaves quiet parts alone', () => {
        const sampleRate = 48000;
        const left = Float32Array.from({ length: sampleRate }, (_, i) => 0.1 * Math.sin(i / 10));
        left[24000] = 1;
        const right = left.slice();
        limitPeaks([left, right], sampleRate, -1.5);
        const ceiling = 10 ** (-1.5 / 20);
        expect(Math.max(...left.map(Math.abs))).toBeLessThanOrEqual(ceiling + 1e-6);
        expect(left[1000]).toBeCloseTo(0.1 * Math.sin(100), 4);
        expect(left[47000]).toBeCloseTo(0.1 * Math.sin(4700), 4);
    });
});
