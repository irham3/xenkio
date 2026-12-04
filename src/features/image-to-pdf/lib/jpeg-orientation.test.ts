import { describe, expect, it } from 'vitest';
import { readJpegOrientation } from './jpeg-orientation';

/** A JPEG header with one EXIF segment holding only the orientation tag. */
function jpegWithOrientation(value: number, little = true): Uint8Array {
    const bytes = new Uint8Array(36);
    const view = new DataView(bytes.buffer);
    view.setUint16(0, 0xffd8);
    view.setUint16(2, 0xffe1);
    view.setUint16(4, 32);
    bytes.set([0x45, 0x78, 0x69, 0x66], 6);
    bytes.set(little ? [0x49, 0x49] : [0x4d, 0x4d], 12);
    view.setUint16(14, 42, little);
    view.setUint32(16, 8, little);
    view.setUint16(20, 1, little);
    view.setUint16(22, 0x0112, little);
    view.setUint16(24, 3, little);
    view.setUint32(26, 1, little);
    view.setUint16(30, value, little);
    return bytes;
}

describe('readJpegOrientation', () => {
    it('reads the tag in both byte orders', () => {
        expect(readJpegOrientation(jpegWithOrientation(6))).toBe(6);
        expect(readJpegOrientation(jpegWithOrientation(8, false))).toBe(8);
    });

    it('falls back to 1 for out-of-range values, non-JPEGs and truncated data', () => {
        expect(readJpegOrientation(jpegWithOrientation(9))).toBe(1);
        expect(readJpegOrientation(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(1);
        expect(readJpegOrientation(jpegWithOrientation(6).slice(0, 24))).toBe(1);
        expect(readJpegOrientation(new Uint8Array())).toBe(1);
    });
});
