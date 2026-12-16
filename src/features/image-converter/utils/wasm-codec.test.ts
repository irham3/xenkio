import { describe, expect, it } from 'vitest';
import { codecFormat, codecQuality } from './wasm-codec';

describe('codecFormat', () => {
    it('picks the codec from the file name', () => {
        expect(codecFormat('a.AVIF')).toBe('avif');
        expect(codecFormat('b.jxl')).toBe('jxl');
        expect(codecFormat('c.jxl.png')).toBeNull();
    });
});

describe('codecQuality', () => {
    it('lowers AVIF to match the other formats and never drops below 1', () => {
        expect(codecQuality('avif', 0.9)).toBe(82);
        expect(codecQuality('jxl', 0.9)).toBe(90);
        expect(codecQuality('avif', 0.05)).toBe(1);
    });
});
