import { describe, expect, it } from 'vitest';
import { arrowHead } from './figure';

describe('arrowHead', () => {
    it('ends at the tip and puts the barbs behind it', () => {
        const [a, tip, b] = arrowHead(0, 0, 100, 0, 2);
        expect(tip).toEqual([100, 0]);
        expect(a[0]).toBeLessThan(100);
        expect(a[1]).toBeCloseTo(-b[1]);
    });
});
