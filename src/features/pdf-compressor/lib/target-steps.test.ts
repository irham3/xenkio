import { describe, expect, it } from 'vitest';
import { MAX_PASSES, MIN_QUALITY, planTargetSteps, type Attempt } from './target-steps';

// Bigger images and higher quality give bigger files, as a real encoder does.
const size = ({ quality, maxSide }: Attempt) => Math.round(quality * Math.min(maxSide, 4000));

describe('planTargetSteps', () => {
    it('keeps the current image size and finds the best quality that fits', async () => {
        let calls = 0;
        const out = await planTargetSteps(1000, { quality: 0.65, maxSide: 2000 }, async (a) => (calls++, size(a)));
        expect(out.reached).toBe(true);
        expect(out.maxSide).toBe(2000);
        expect(out.bytes).toBeLessThanOrEqual(1000);
        expect(out.quality).toBeGreaterThan(0.4);
        expect(calls).toBeLessThanOrEqual(MAX_PASSES);
    });

    it('steps the image size down when even the lowest quality is too big', async () => {
        const out = await planTargetSteps(300, { quality: 0.65, maxSide: 3000 }, async (a) => size(a));
        expect(out.reached).toBe(true);
        expect(out.maxSide).toBeLessThan(3000);
    });

    it('reports the smallest result and never claims success when the target is out of reach', async () => {
        let calls = 0;
        const out = await planTargetSteps(10, { quality: 0.65, maxSide: 2000 }, async (a) => (calls++, size(a)));
        expect(out.reached).toBe(false);
        expect(out.quality).toBe(MIN_QUALITY);
        expect(out.maxSide).toBe(1000);
        expect(calls).toBeLessThanOrEqual(MAX_PASSES);
    });

    it('only searches quality when sizes are fixed (flattening)', async () => {
        const out = await planTargetSteps(
            500,
            { quality: 0.65, maxSide: Infinity },
            async (a) => size({ ...a, maxSide: 1000 }),
            [Infinity],
        );
        expect(out.reached).toBe(true);
        expect(out.maxSide).toBe(Infinity);
    });
});
