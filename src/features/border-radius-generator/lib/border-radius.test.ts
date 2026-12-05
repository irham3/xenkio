import { describe, expect, it } from 'vitest';
import { buildBorderRadius } from './border-radius';

describe('buildBorderRadius', () => {
    it('collapses equal corners and uses the slash form for ellipses', () => {
        expect(
            buildBorderRadius({ unit: 'px', horizontal: [8, 8, 8, 8], vertical: [8, 8, 8, 8], elliptical: false }),
        ).toBe('8px');
        expect(
            buildBorderRadius({
                unit: '%',
                horizontal: [10, 20, 30, 40],
                vertical: [10, 20, 30, 40],
                elliptical: true,
            }),
        ).toBe('10% 20% 30% 40%');
        expect(
            buildBorderRadius({ unit: 'px', horizontal: [10, 20, 30, 40], vertical: [5, 5, 5, 5], elliptical: true }),
        ).toBe('10px 20px 30px 40px / 5px');
    });
});
