import { describe, expect, it } from 'vitest';
import { pairedSide, sanitizeDimension, simplifyRatio } from './aspect-ratio-utils';

describe('aspect ratio utils', () => {
    it('simplifies ratios', () => {
        expect(simplifyRatio(1920, 1080)).toEqual([16, 9]);
        expect(simplifyRatio(8.5, 11)).toEqual([17, 22]);
        expect(simplifyRatio(2.39, 1)).toEqual([239, 100]);
    });

    it('pairs sides at the same ratio', () => {
        expect(pairedSide(1280, 1920, 1080).value).toBe(720);
        expect(pairedSide(1001, 1920, 1080).value).toBe(563);
        expect(pairedSide(4.25, 8.5, 11).value).toBe(5.5);
        expect(pairedSide(1, 1000, 1).value).toBe(1);
    });

    it('cleans typed dimensions', () => {
        expect(sanitizeDimension('1,920')).toBe('1920');
        expect(sanitizeDimension('8,5')).toBe('8.5');
        expect(sanitizeDimension('1920.')).toBe('1920.');
        expect(sanitizeDimension('007px')).toBe('7');
        expect(sanitizeDimension('1.2.3')).toBe('1.23');
    });
});
