import { describe, expect, it } from 'vitest';
import { generateSlug } from './slugify';

const slug = (text: string, max = 0) => generateSlug(text, 'hyphen', max, true);

describe('generateSlug', () => {
    it('folds Latin accents and special letters', () => {
        expect(slug("  Crème Brûlée: Straße/Øl_đ Łódź's ﬁle  ")).toBe('creme-brulee-strasse-ol-d-lodzs-file');
        expect(slug('İstanbul')).toBe('istanbul');
    });
    it('keeps other scripts intact', () => {
        expect(slug('Привет, мой мир!')).toBe('привет-мой-мир');
        expect(slug('हिन्दी が 한글')).toBe('हिन्दी-が-한글');
    });
    it('drops emoji and symbols', () => {
        expect(slug('I ❤️ 𝔘nicode')).toBe('i-unicode');
        expect(slug('!!!')).toBe('');
    });
    it('truncates on whole characters and word boundaries', () => {
        expect(slug('hello world', 6)).toBe('hello');
        expect(slug('ab 𠮷𠮷', 4)).toBe('ab');
    });
    it('supports other separators and keeping case', () => {
        expect(generateSlug('A.b c', 'dot', 0, false)).toBe('A.b.c');
    });
});
