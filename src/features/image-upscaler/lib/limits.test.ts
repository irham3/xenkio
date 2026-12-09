import { describe, expect, it } from 'vitest';
import { maxOutputWidth, outputSizeProblem } from './limits';

describe('output limits', () => {
    it('lets a 12 MP photo through at 2× but not at 4×', () => {
        expect(outputSizeProblem(4000, 3000, 2)).toBeNull();
        expect(outputSizeProblem(4000, 3000, 4)).toMatch(/16000 × 12000 px \(192 MP\).*8164 px or less/);
    });

    it('suggests a width that fits', () => {
        const width = maxOutputWidth(4000, 3000);
        expect(outputSizeProblem(4000, 3000, width / 4000)).toBeNull();
        expect(maxOutputWidth(500, 400)).toBe(2000);
        expect(maxOutputWidth(100, 9000)).toBeLessThanOrEqual(182);
    });
});
