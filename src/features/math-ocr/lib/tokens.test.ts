import { describe, expect, it } from 'vitest';
import { decodeTokens, loopStart, normalizeFormula } from './tokens';

describe('decodeTokens', () => {
    it('joins byte-level pieces, with Ġ as a space and multi-byte characters intact', () => {
        const vocabulary = { '\\frac': 5, Ġ: 6, '{': 7, Ã: 8, '©': 9 };
        expect(decodeTokens(vocabulary, [6, 5, 6, 7, 8, 9])).toBe('\\frac {é');
    });
});

it('makes small-caps variables renderable without rewriting full words', () => {
    expect(normalizeFormula('\\textsc { x } + 2 = 5')).toBe('\\mathrm{x} + 2 = 5');
    expect(normalizeFormula('\\textsc{Area}')).toBe('\\textsc{Area}');
});

describe('loopStart', () => {
    it('keeps one copy of a block repeated at the end', () => {
        const stuck = [1, 9, 8, ...Array.from({ length: 6 }, () => [4, 5, 6]).flat()];
        expect(loopStart(stuck)).toBe(6);
    });

    it('leaves ordinary and short repeats alone', () => {
        expect(loopStart([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])).toBeNull();
        expect(loopStart([7, 7, 7, 7, 7])).toBeNull();
    });
});
