import { describe, expect, it } from 'vitest';
import { CONTEXT_LENGTH, createClipTokenizer } from './clip-tokenizer';

// A tiny vocabulary: single letters, merged pairs and the special tokens.
const vocab: Record<string, number> = {
    'c</w>': 1,
    a: 2,
    't</w>': 3,
    at: 4,
    'at</w>': 5,
    'cat</w>': 6,
    'a</w>': 7,
    '<|startoftext|>': 100,
    '<|endoftext|>': 101,
};
const merges = ['#version: 0.2', 'a t</w>', 'c at</w>'].join('\n');

describe('createClipTokenizer', () => {
    const tokenize = createClipTokenizer(vocab, merges);

    it('merges pieces by rank and pads to the context length', () => {
        const ids = tokenize('  A CAT ');
        expect(ids).toHaveLength(CONTEXT_LENGTH);
        expect([...ids.slice(0, 5)]).toEqual([100, 7, 6, 101, 101]);
    });

    it('keeps the end token when the text is too long', () => {
        const ids = tokenize('a '.repeat(100));
        expect(ids[CONTEXT_LENGTH - 2]).toBe(7);
        expect(ids[CONTEXT_LENGTH - 1]).toBe(101);
    });
});
