import { describe, expect, it } from 'vitest';
import { CLEAN_QUALITY, findQualityForTarget, fitTarget, MAX_ENCODES } from './target-size';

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

describe('fitTarget', () => {
    // Bytes grow with quality and with the picture's area.
    const encode = async (quality: number, maxSide: number) => Math.round(quality * maxSide * maxSide * 0.1);

    it('keeps the chosen size while the quality stays clean', async () => {
        const result = await fitTarget(encode, 200_000, 1920);
        expect(result).toMatchObject({ reached: true, maxSide: 1920 });
        expect(result.quality).toBeGreaterThanOrEqual(CLEAN_QUALITY);
    });

    it('makes the picture smaller before the quality turns blocky', async () => {
        const result = await fitTarget(encode, 50_000, 1920);
        expect(result).toMatchObject({ reached: true, maxSide: 1024 });
        expect(result.bytes).toBeLessThanOrEqual(50_000);
        expect(result.quality).toBeGreaterThanOrEqual(CLEAN_QUALITY);
    });

    it('reports a miss at the smallest size and lowest quality', async () => {
        const result = await fitTarget(encode, 1_000, 1920);
        expect(result).toMatchObject({ reached: false, maxSide: 480, quality: 0.1 });
    });
});
