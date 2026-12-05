import { describe, expect, it } from 'vitest';
import { addAffixes } from './affix';

describe('addAffixes', () => {
    it('affixes each line, skipping blanks and keeping the final newline', () => {
        expect(addAffixes('a\n\nb\n', '"', '",', 'lines', true)).toEqual({
            output: '"a",\n\n"b",\n',
            affectedCount: 2,
        });
        expect(addAffixes('a\n\nb', '-', '', 'lines', false).output).toBe('-a\n-\n-b');
    });
    it('puts the suffix before a carriage return, not after it', () => {
        expect(addAffixes('a\r\nb', '', ';', 'lines', true).output).toBe('a;\nb;');
    });
    it('wraps the whole text', () => {
        expect(addAffixes('a\nb', '[', ']', 'whole', true)).toEqual({ output: '[a\nb]', affectedCount: 1 });
    });
});
