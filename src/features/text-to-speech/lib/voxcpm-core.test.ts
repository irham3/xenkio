import { describe, expect, it } from 'vitest';
import { diffusionTimes, seededNoise, splitChineseTokens } from './voxcpm-core';

describe('voxcpm core', () => {
    it('runs the diffusion from 1 down to 0, in ten steps', () => {
        const times = diffusionTimes();
        expect(times).toHaveLength(11);
        expect(times[0]).toBeCloseTo(1);
        expect(times[10]).toBeCloseTo(0);
        expect(times.every((time, i) => i === 0 || time < times[i - 1])).toBe(true);
    });

    it('gives the same noise for the same seed, and other noise for another', () => {
        const draw = (seed: number) => Array.from({ length: 4 }, seededNoise(seed));
        expect(draw(7)).toEqual(draw(7));
        expect(draw(7)).not.toEqual(draw(8));
    });

    it('splits a token of several Chinese characters and leaves the rest', () => {
        expect(splitChineseTokens([5, 9, 6], new Map([[9, [1, 2]]]))).toEqual([5, 1, 2, 6]);
    });
});
