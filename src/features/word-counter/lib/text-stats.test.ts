import { describe, expect, it } from 'vitest';
import { computeStats, computeTopWords, countCharacters, countWords } from './text-stats';

describe('text stats', () => {
    it('counts words', () => {
        expect(countWords("Don't stop — e-mail me, it's 3.14!")).toBe(6);
        expect(countWords('# - | ```')).toBe(0);
        expect(countWords('שלום עולם')).toBe(2);
    });
    it('segments unspaced scripts', () => {
        expect(countWords('我喜欢学习中文')).toBeGreaterThanOrEqual(3);
    });
    it('counts graphemes as characters', () => {
        expect(countCharacters('a👨‍👩‍👧é')).toBe(3);
    });
    it('computes sentences, paragraphs, lines and times', () => {
        const stats = computeStats('Hi there. Bye\n\n我很好。再见');
        expect([stats.sentences, stats.paragraphs, stats.lines]).toEqual([4, 2, 3]);
        expect(computeStats('word '.repeat(399)).readingTime).toBe('2 min');
        expect(computeStats('  \n ').sentences).toBe(0);
        expect(computeStats('').lines).toBe(0);
    });
    it('stays linear on long runs of dots', () => {
        expect(computeStats(`Pi is 3.14${'.'.repeat(100_000)}x`).sentences).toBe(1);
    });
    it('folds case in the top words', () => {
        expect(computeTopWords('Café café cafe', 1)[0].word).toBe('café');
    });
});
