import { describe, expect, it } from 'vitest';
import { sentenceChunks } from './use-kokoro';

describe('sentenceChunks', () => {
    it('gives each sentence and line its own chunk and keeps decimals together', () => {
        expect(sentenceChunks('It costs 3.5 dollars. Really?\nYes\n\n')).toEqual([
            'It costs 3.5 dollars.',
            'Really?',
            'Yes',
        ]);
    });
});
