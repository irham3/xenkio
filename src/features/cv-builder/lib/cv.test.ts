import { describe, expect, it } from 'vitest';
import { emptyCv, parseCv, sampleCv } from './data';
import { LAYOUTS, PAPERS, layOut, wrap, type Op } from './layout';

const measure = (text: string, size: number) => text.length * size * 0.5;
const texts = (pages: Op[][]) => pages.flat().flatMap((op) => (op.kind === 'text' ? [op.text] : []));

describe('CV builder', () => {
    it('reads back its own file and drops values of the wrong kind', () => {
        const saved = JSON.stringify({ ...sampleCv(), phone: 42, sections: 'none', extra: true });

        const cv = parseCv(saved);

        expect(cv).toEqual({ ...sampleCv(), phone: '', sections: [] });
        expect(() => parseCv('{"title":"x"}')).toThrow('not a CV');
    });

    it('wraps to the width and splits only a word that cannot fit', () => {
        expect(wrap('one two three abcdefghij', 7, (text) => text.length)).toEqual([
            'one two',
            'three',
            'abcdefg',
            'hij',
        ]);
    });

    it('continues on a new page and keeps every line inside the paper', () => {
        const cv = { ...emptyCv(), name: 'A', skills: Array.from({ length: 80 }, (_, i) => `skill ${i}`).join('\n') };

        const pages = layOut(cv, LAYOUTS[0], PAPERS[0], measure);

        expect(pages.length).toBeGreaterThan(1);
        expect(pages.flat().every((op) => op.y <= PAPERS[0].height - 40)).toBe(true);
        expect(texts(pages)).toContain('skill 79');
    });
});
