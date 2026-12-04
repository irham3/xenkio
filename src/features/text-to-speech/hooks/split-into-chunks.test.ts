import { describe, expect, it } from 'vitest';
import { splitIntoChunks } from './use-text-to-speech';

describe('splitIntoChunks', () => {
    it('keeps short text as one chunk', () => {
        expect(splitIntoChunks('Halo dunia.')).toEqual(['Halo dunia.']);
    });

    it('keeps every chunk under the engine limit and loses no words', () => {
        const sentence = 'kata '.repeat(100).trim() + '.';
        const text = `Satu. ${sentence} Dua!`;
        const chunks = splitIntoChunks(text);
        expect(chunks.every((chunk) => chunk.length <= 160)).toBe(true);
        expect(chunks.join(' ').replace(/\s+/g, ' ')).toBe(text);
    });

    it('returns nothing for blank text', () => {
        expect(splitIntoChunks('   ')).toEqual([]);
    });
});
