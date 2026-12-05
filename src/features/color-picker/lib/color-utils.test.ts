import { describe, expect, it } from 'vitest';
import {
    compositeOver,
    contrastRatio,
    formatRatio,
    hslToRgb,
    normalizeHex,
    relativeLuminance,
    rgbToHsl,
    rgbToOklch,
} from './color-utils';

describe('WCAG contrast', () => {
    it('matches the spec reference values', () => {
        expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 10);
        expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
        // #767676 is the lightest grey that passes AA on white.
        expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
        expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
        expect(relativeLuminance('#FF0000')).toBeCloseTo(0.2126, 4);
    });
    it('truncates so a failing ratio never reads as a pass', () => {
        expect(formatRatio(4.4996)).toBe('4.49');
        expect(formatRatio(21)).toBe('21.00');
    });
    it('composites a translucent foreground before measuring', () => {
        expect(compositeOver('#00000080', '#FFFFFF')).toBe('#7F7F7F');
    });
});

describe('conversions', () => {
    it('parses short, alpha and bad hex', () => {
        expect(normalizeHex('abc')).toBe('#AABBCC');
        expect(normalizeHex('#ff000080', true)).toBe('#FF000080');
        expect(normalizeHex('#ff000080')).toBeNull();
        expect(normalizeHex('#12345')).toBeNull();
        expect(normalizeHex('')).toBeNull();
    });
    it('round-trips HSL', () => {
        const { h, s, l } = rgbToHsl(255, 128, 0);
        expect([h, s, l]).toEqual([30.117647058823529, 100, 50]);
        expect(hslToRgb(30.117647058823529, 100, 50)).toEqual({ r: 255, g: 128, b: 0 });
        expect(rgbToHsl(0, 0, 0)).toEqual({ h: 0, s: 0, l: 0 });
    });
    it('converts to OKLCH with Ottosson reference values', () => {
        const white = rgbToOklch(255, 255, 255);
        expect(white.l).toBeCloseTo(1, 4);
        expect(white.c).toBeLessThan(1e-4);
        const red = rgbToOklch(255, 0, 0);
        expect(red.l).toBeCloseTo(0.62796, 4);
        expect(red.c).toBeCloseTo(0.25768, 4);
        expect(red.h).toBeCloseTo(29.234, 2);
    });
});
