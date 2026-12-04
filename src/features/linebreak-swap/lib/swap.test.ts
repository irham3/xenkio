import { describe, expect, it } from 'vitest';
import { applySwap } from './swap';

describe('applySwap', () => {
    it('splits words onto lines, keeping blank lines and non-breaking spaces', () => {
        expect(applySwap('  a  b\t c \n\nd e', 'space-to-newline')).toBe('a\nb\nc\n\nd e');
    });
    it('joins lines with spaces and handles CRLF and Unicode separators', () => {
        expect(applySwap('a\r\n b \r\n\r\nc d', 'newline-to-space')).toBe('a b c d');
        expect(applySwap('', 'newline-to-space')).toBe('');
    });
});
