import { describe, expect, it } from 'vitest';
import { MAX_ANALYZED_CODE_POINTS, analyzeText, getDisplayChar } from './unicode-utils';

describe('analyzeText', () => {
    it('finds blocks', () => {
        expect(analyzeText('Aạក⠀😀').chars.map((c) => c.block)).toEqual([
            'Basic Latin',
            'Latin Extended Additional',
            'Khmer',
            'Braille Patterns',
            'Emoticons',
        ]);
    });
    it('does not flag ordinary whitespace but flags invisible characters and lone surrogates', () => {
        expect(analyzeText('a b\r\n\t').stats.specialCount).toBe(0);
        const hidden = analyzeText('​⁦ \uD800').chars;
        expect(hidden.map((c) => c.isSpecial)).toEqual([true, true, true, true]);
        expect(hidden[3].utf8Bytes).toEqual([0xef, 0xbf, 0xbd]);
        expect(hidden[3].categoryCode).toBe('Cs');
    });
    it('counts code points and graphemes separately', () => {
        const { stats } = analyzeText('👨‍👩‍👧é');
        expect(stats.totalCodePoints).toBe(6);
        expect(stats.graphemeCount).toBe(2);
    });
    it('shows a placeholder for bidi controls', () => {
        expect(getDisplayChar('‮').isPlaceholder).toBe(true);
    });
    it('truncates huge input on a code point boundary', () => {
        const long = analyzeText('😀'.repeat(MAX_ANALYZED_CODE_POINTS + 1));
        expect(long.truncated).toBe(true);
        expect(long.input).toHaveLength(MAX_ANALYZED_CODE_POINTS * 2);
    });
    it('handles empty input', () => {
        expect(analyzeText('').stats.totalCodePoints).toBe(0);
    });
});
