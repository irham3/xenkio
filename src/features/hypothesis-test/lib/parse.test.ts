import { describe, expect, it } from 'vitest';
import { parseGroups, parseList, parseNumbers, parsePairs, parseSetting, parseTable, parseTwoGroups } from './parse';

describe('hypothesis-test parsing', () => {
    it('reads numbers from typed and pasted text', () => {
        expect(parseNumbers('1, 2.5\n-3  4e1,')).toEqual([1, 2.5, -3, 40]);
        expect(parseNumbers('Score\n1\n2')).toEqual([1, 2]);
        expect(parseNumbers('2,5\t3,25\r\n4\t5')).toEqual([2.5, 3.25, 4, 5]);
        expect(parseNumbers('1;2;3')).toEqual([1, 2, 3]);
        expect(() => parseNumbers('1 2 x')).toThrow(/not a number/);
        expect(() => parseNumbers('-\n2')).toThrow(/not a number/);
        expect(() => parseNumbers('1,234\t5,678')).toThrow(/ambiguous/);
    });

    it('treats blank spreadsheet cells as missing, never zero', () => {
        expect(parseGroups('\t12\t10\n14\t\t11\n13\t16')).toEqual([
            [14, 13],
            [12, 16],
            [10, 11],
        ]);
        expect(parseTwoGroups('1\t2\n3\t4\n5\t', '')).toEqual([
            [1, 3, 5],
            [2, 4],
        ]);
        expect(parseTwoGroups('1 2', '3 4 5')).toEqual([
            [1, 2],
            [3, 4, 5],
        ]);
        expect(() => parseTwoGroups('1\n2', '')).toThrow(/both/);
    });

    it('pairs, lists, tables and settings', () => {
        expect(parsePairs('Before\tAfter\n1\t2\n3\t4', '')).toEqual([
            [1, 3],
            [2, 4],
        ]);
        expect(parsePairs('1 3', '2 4')).toEqual([
            [1, 3],
            [2, 4],
        ]);
        expect(() => parsePairs('1\t2\n3\t', '')).toThrow(/two values/);
        expect(() => parsePairs('1 2 3', '1 2')).toThrow(/same number/);
        expect(() => parseList('1,,3')).toThrow(/missing/);
        expect(parseTable('10\t20\t\n30\t40\t')).toEqual([
            [10, 20],
            [30, 40],
        ]);
        expect(() => parseTable('10\t20\n30\t')).toThrow(/empty cell/);
        expect(parseSetting('-1,5', 'μ₀')).toBe(-1.5);
        expect(() => parseSetting('', 'σ', true)).toThrow(/greater than 0/);
    });
});
