import { describe, expect, it } from 'vitest';
import { getBarcodeError, gs1CheckDigit, normalizeBarcodeValue } from './barcode-validation';

describe('barcode validation', () => {
    it('computes the GS1 check digit', () => {
        expect(gs1CheckDigit('400638133393')).toBe(1);
        expect(gs1CheckDigit('9638507')).toBe(4);
    });

    it('accepts a body or a correct full EAN-13 and rejects a wrong digit or length', () => {
        expect(getBarcodeError('EAN13', '400638133393')).toBeNull();
        expect(getBarcodeError('EAN13', '4006381333931')).toBeNull();
        expect(getBarcodeError('EAN13', '4006381333932')).toMatch(/check digit should be 1/);
        expect(getBarcodeError('EAN13', '12345')).toMatch(/needs 12 digits/);
        expect(getBarcodeError('EAN13', '40063813339a')).toMatch(/digits only/);
    });

    it('enforces per-format character rules', () => {
        expect(getBarcodeError('CODE128', '')).toBe('Please enter a value.');
        expect(getBarcodeError('CODE128', 'héllo')).toMatch(/printable ASCII/);
        expect(getBarcodeError('ITF', '123')).toMatch(/even number/);
        expect(getBarcodeError('pharmacode', '2')).toMatch(/3 to 131070/);
        expect(getBarcodeError('CODE39', 'AB-12 .')).toBeNull();
        expect(getBarcodeError('CODE39', 'ab_1')).toMatch(/supports/);
    });

    it('drops spaces only for numeric formats', () => {
        expect(normalizeBarcodeValue('EAN13', '4 006381 33393 1')).toBe('4006381333931');
        expect(normalizeBarcodeValue('CODE128', 'a b')).toBe('a b');
    });
});
