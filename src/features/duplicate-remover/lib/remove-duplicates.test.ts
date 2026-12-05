import { describe, expect, it } from 'vitest';
import { removeDuplicates, type DedupeOptions } from './remove-duplicates';

const options: DedupeOptions = {
    caseSensitive: false,
    trimWhitespace: true,
    removeEmptyLines: true,
    sortOutput: false,
};

describe('removeDuplicates', () => {
    it('handles CRLF, trim, case and empty lines', () => {
        expect(removeDuplicates('b\r\n a\r\n\r\nB\r\na \r\n', options)).toEqual({
            output: 'b\na\n',
            totalLines: 5,
            uniqueLines: 2,
            duplicatesRemoved: 2,
            emptyRemoved: 1,
        });
    });
    it('matches composed and decomposed forms', () => {
        expect(removeDuplicates('é\né', options).uniqueLines).toBe(1);
    });
    it('sorts numerically when asked', () => {
        expect(removeDuplicates('10\n9\n10', { ...options, sortOutput: true }).output).toBe('9\n10');
    });
    it('handles empty input', () => {
        expect(removeDuplicates('', options).totalLines).toBe(0);
    });
});
