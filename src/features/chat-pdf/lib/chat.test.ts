import { describe, expect, it } from 'vitest';
import { isScanned, passagesFrom, search } from './passages';

const vector = (x: number, y: number) => Float32Array.of(x, y);

describe('chat with PDF', () => {
    it('keeps every passage on its own page', () => {
        const long = Array.from({ length: 200 }, (_, i) => `w${i}`).join(' ');
        const passages = passagesFrom([long, '', 'last page']);

        expect(passages.map((passage) => passage.page)).toEqual([1, 1, 1, 3]);
        expect(passages[2].text.endsWith('w199')).toBe(true);
    });

    it('returns nothing when no passage is like the question', () => {
        const passages = [
            { page: 1, text: 'a' },
            { page: 2, text: 'b' },
        ];
        const vectors = [vector(1, 0), vector(0.6, 0.8)];

        expect(search(passages, vectors, vector(0, 1), 0.3).map((match) => match.page)).toEqual([2]);
        expect(search(passages, vectors, vector(0, -1), 0.3)).toEqual([]);
    });

    it('tells a scanned file from a written one', () => {
        expect(isScanned(['', ' 2 '])).toBe(true);
        expect(isScanned(['A page with a whole sentence written on it.'])).toBe(false);
    });
});
