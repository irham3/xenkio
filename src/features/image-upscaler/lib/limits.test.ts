import { describe, expect, it } from 'vitest';
import { outputSizeProblem } from './limits';

describe('outputSizeProblem', () => {
    it('only refuses what the browser cannot hold, and says how big it was', () => {
        const out = { width: 16000, height: 12000 };
        expect(outputSizeProblem(out, () => true)).toBeNull();
        expect(outputSizeProblem(out, () => false)).toMatch(/16000 × 12000 px \(192 MP\)/);
    });
});
