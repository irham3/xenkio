import { describe, expect, it } from 'vitest';
import { numberLabel } from './stamps';

describe('numberLabel', () => {
    it('writes the three formats', () => {
        expect(numberLabel('n', 3, 10)).toBe('3');
        expect(numberLabel('page-n', 3, 10)).toBe('Page 3');
        expect(numberLabel('page-n-of-m', 3, 10)).toBe('Page 3 of 10');
    });
});
