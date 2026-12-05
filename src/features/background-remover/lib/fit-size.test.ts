import { describe, expect, it } from 'vitest';
import { fitWithin } from './fit-size';

describe('fitWithin', () => {
    it('leaves small images alone', () => {
        expect(fitWithin(4096, 3000)).toBeNull();
    });
    it('shrinks the longest side to the limit and keeps the ratio', () => {
        expect(fitWithin(8192, 4096)).toEqual({ width: 4096, height: 2048 });
        expect(fitWithin(3000, 6000)).toEqual({ width: 2048, height: 4096 });
    });
});
