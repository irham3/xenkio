import { describe, expect, it } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { drawableText, unsupportedCharacters } from './draw';
import { batesLabel, fillTemplate, numberLabel, toRoman } from './labels';
import { parsePageRange, selectedPages } from './page-range';

const context = { n: 4, total: 12, file: 'report', date: '10 Dec 2026' };

describe('labels', () => {
    it('writes each number format', () => {
        expect(numberLabel('page-n-of-total', context)).toBe('Page 4 of 12');
        expect(numberLabel('roman-lower', context)).toBe('iv');
        expect(toRoman(1994)).toBe('MCMXCIV');
        expect(numberLabel('custom', context, '{n}/{TOTAL} {file} {x}')).toBe('4/12 report {x}');
        expect(fillTemplate('Printed {date}', context)).toBe('Printed 10 Dec 2026');
        expect(batesLabel('ACME', 42, 6)).toBe('ACME000042');
    });

    it('reads page ranges and rejects the rest', () => {
        const parsed = parsePageRange('8-, 2-3, 5');
        expect(parsed.ok && selectedPages(parsed.runs, 9)).toEqual([1, 2, 4, 7, 8]);
        const open = parsePageRange('-2');
        expect(open.ok && selectedPages(open.runs, 5)).toEqual([0, 1]);
        for (const bad of ['0', '5-2', 'a', '-']) expect(parsePageRange(bad).ok).toBe(false);
    });

    it('flags exactly the characters the standard fonts cannot encode', async () => {
        const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica);
        const latin = 'Halaman 1 – “Rahasia” © Ünïcødé €';
        expect(unsupportedCharacters(latin)).toEqual([]);
        expect(() => font.encodeText(latin)).not.toThrow();
        expect(unsupportedCharacters('页 1 Страница')).toEqual(['页', 'С', 'т', 'р', 'а', 'н', 'и', 'ц']);
        expect(drawableText('报告 Q3 é')).toBe('?? Q3 é');
    });
});
