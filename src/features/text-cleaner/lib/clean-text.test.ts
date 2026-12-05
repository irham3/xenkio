import { describe, expect, it } from 'vitest';
import { cleanText, type CleaningOptions } from './clean-text';

const all: CleaningOptions = {
    trimLines: true,
    multipleSpaces: true,
    blankLines: false,
    duplicateLines: true,
    trailingNewlines: true,
    tabs: true,
};

describe('cleanText', () => {
    it('trims, collapses, dedupes and strips trailing blank lines', () => {
        expect(cleanText(' a   b\r\n a   b \r\nc\r\n\r\n  \r\n', all)).toBe('a b\nc');
    });
    it('collapses non-breaking spaces', () => {
        expect(cleanText('a  b', all)).toBe('a b');
    });
    it('stays linear on 200k newlines', () => {
        expect(cleanText(`${'\n'.repeat(200_000)}x`, all)).toBe('\nx');
    });
});
