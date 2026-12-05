import { describe, expect, it } from 'vitest';
import { runPool } from './pool';

describe('runPool', () => {
    it('never runs more than the limit at once and finishes every item', async () => {
        let running = 0;
        let peak = 0;
        let done = 0;
        await runPool([1, 2, 3, 4, 5], 2, async () => {
            running++;
            peak = Math.max(peak, running);
            await new Promise((resolve) => setTimeout(resolve, 5));
            running--;
            done++;
        });
        expect(peak).toBe(2);
        expect(done).toBe(5);
    });
});
