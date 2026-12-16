import { describe, expect, it } from 'vitest';
import { decodeTokens } from './tokens';

describe('decodeTokens', () => {
    it('joins byte-level pieces, with Ġ as a space and multi-byte characters intact', () => {
        const vocabulary = { '\\frac': 5, Ġ: 6, '{': 7, Ã: 8, '©': 9 };
        expect(decodeTokens(vocabulary, [6, 5, 6, 7, 8, 9])).toBe('\\frac {é');
    });
});
