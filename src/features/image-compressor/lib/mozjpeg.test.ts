import { describe, expect, it } from 'vitest';
import { fitSide, mozQuality } from './mozjpeg';

describe('mozjpeg helpers', () => {
    it('maps the slider onto MozJPEG quality, staying in range', () => {
        expect(mozQuality(0.6)).toBe(64);
        expect(mozQuality(0.75)).toBe(78);
        expect(mozQuality(1)).toBe(100);
        expect(mozQuality(0.1)).toBe(19);
    });

    it('shrinks to the long side and never enlarges', () => {
        expect(fitSide(4000, 2000, 1000)).toEqual({ width: 1000, height: 500 });
        expect(fitSide(800, 600, 1920)).toEqual({ width: 800, height: 600 });
        expect(fitSide(800, 600, 0)).toEqual({ width: 800, height: 600 });
    });
});
