import { describe, expect, it } from 'vitest';
import { sortText, type SortOptions } from './sort-utils';

const sort = (input: string, overrides: Partial<SortOptions> = {}) =>
    sortText(input, {
        mode: 'alpha-asc',
        delimiter: 'line',
        caseSensitive: false,
        removeDuplicates: false,
        trimItems: true,
        removeEmpty: true,
        ...overrides,
    }).output;

describe('sortText', () => {
    it('removes duplicates without reordering', () => {
        expect(sort('b\na\nB\nb', { mode: 'original', removeDuplicates: true })).toBe('b\na');
    });
    it('sorts lines and keeps the final newline', () => {
        expect(sort('b\r\na\n')).toBe('a\nb\n');
        expect(sort('b\n\na\n', { removeEmpty: false })).toBe('\na\nb\n');
    });
    it('uses locale-aware collation', () => {
        expect(sort('b\nB\na', { caseSensitive: true })).toBe('a\nB\nb');
        expect(sort('f\né\ne')).toBe('e\né\nf');
    });
    it('sorts naturally and numerically', () => {
        expect(sort('a10\na2', { mode: 'natural-asc' })).toBe('a2\na10');
        expect(sort('x\n1,200\n.5\nitem-3\n-4', { mode: 'numeric-asc' })).toBe('-4\n.5\nitem-3\n1,200\nx');
        expect(sort('x\n1\n2', { mode: 'numeric-desc' })).toBe('2\n1\nx');
    });
    it('measures length in graphemes', () => {
        expect(sort('abc\n👨‍👩‍👧\nab', { mode: 'length-asc' })).toBe('👨‍👩‍👧\nab\nabc');
    });
    it('dedupes and honours other delimiters', () => {
        expect(sort('b, a,b', { delimiter: 'comma', removeDuplicates: true })).toBe('a, b');
        expect(sort('b, a', { delimiter: 'comma', trimItems: false })).toBe(' a,b');
        expect(sort('b a  c', { delimiter: 'space', mode: 'alpha-desc' })).toBe('c b a');
    });
    it('returns nothing for empty input', () => {
        expect(
            sortText('', {
                mode: 'alpha-asc',
                delimiter: 'line',
                caseSensitive: false,
                removeDuplicates: false,
                trimItems: true,
                removeEmpty: true,
            }).count,
        ).toBe(0);
    });
});
