import { describe, expect, it } from 'vitest';
import { fromRoman, toRoman } from './roman';

describe('roman numerals', () => {
    it('converts both ways for every value from 1 to 3999', () => {
        for (let number = 1; number <= 3999; number++) {
            const roman = toRoman(String(number));
            expect('value' in roman && fromRoman(roman.value)).toEqual({ value: number });
        }
        expect(toRoman('1994')).toEqual({ value: 'MCMXCIV' });
        expect(fromRoman('mmxxvi')).toEqual({ value: 2026 });
    });

    it('refuses numbers out of range or not whole', () => {
        for (const text of ['0', '4000', '-1', '1.5', 'ten']) expect(toRoman(text)).toHaveProperty('error');
    });

    it('refuses numerals that are not standard', () => {
        for (const text of ['IIII', 'VX', 'IC', 'MMMM', 'ABC']) expect(fromRoman(text)).toHaveProperty('error');
    });
});
