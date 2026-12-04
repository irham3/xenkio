import { describe, expect, it } from 'vitest';
import { applyReversal } from './reverse-text';

describe('applyReversal', () => {
    it('reverses by grapheme, keeping emoji, flags and accents whole', () => {
        expect(applyReversal('ab👨‍👩‍👧🇮🇩é', 'characters')).toBe('é🇮🇩👨‍👩‍👧ba');
        expect(applyReversal('é👍🏽x', 'characters')).toBe('x👍🏽é');
    });
    it('reverses words, word order, lines and line order', () => {
        expect(applyReversal('ab cd\nef', 'words')).toBe('ba dc\nfe');
        expect(applyReversal('one  two\nthree', 'word-order')).toBe('two  one\nthree');
        expect(applyReversal('a\nb\n', 'line-order')).toBe('b\na\n');
        expect(applyReversal('ab\ncd', 'lines')).toBe('ba\ndc');
    });
    it('does not move a carriage return to the front of the line', () => {
        expect(applyReversal('ab cd\r\nef', 'word-order')).toBe('cd ab\nef');
        expect(applyReversal('ab\r\ncd', 'lines')).toBe('ba\ndc');
        expect(applyReversal('ab\r\ncd\r\nef', 'line-order')).toBe('ef\ncd\nab');
    });
});
