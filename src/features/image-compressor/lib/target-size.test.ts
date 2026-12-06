import { describe, expect, it } from 'vitest';
import { findQualityForTarget, MAX_ENCODES } from './target-size';

// Output size grows with quality, like a real encoder.
const fake = (calls: number[]) => async (q: number) => {
    calls.push(q);
    return Math.round(q * 1000);
};

describe('findQualityForTarget', () => {
    it('finds the highest quality under the target within the call cap', async () => {
        const calls: number[] = [];
        const result = await findQualityForTarget(fake(calls), 600);
        expect(result.reached).toBe(true);
        expect(result.bytes).toBeLessThanOrEqual(600);
        expect(result.quality).toBeGreaterThan(0.5);
        expect(calls.length).toBeLessThanOrEqual(MAX_ENCODES);
    });

    it('says so when even the lowest quality is too big', async () => {
        const calls: number[] = [];
        const result = await findQualityForTarget(fake(calls), 50);
        expect(result).toEqual({ quality: 0.1, bytes: 100, reached: false });
        expect(calls).toEqual([0.1]);
    });
});
