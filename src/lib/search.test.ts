import { describe, expect, it } from 'vitest';
import { TOOLS } from '@/data/tools';
import { searchTools } from './search';

// [query, acceptable slugs, how high one of them must rank]
const CASES: [string, string[], number][] = [
    ['jpg to png', ['image-converter'], 1],
    ['convert image', ['image-converter'], 3],
    ['resize photo', ['image-resizer'], 3],
    ['ocr', ['edit-pdf', 'pdf-to-word'], 3],
    ['compress pdf', ['pdf-compressor'], 1],
    ['stamp pdf', ['stamp-pdf'], 1],
    ['subtitle', ['speech-to-text'], 3],
    ['remove bg', ['background-remover'], 1],
    ['edit pdf', ['edit-pdf'], 1],
    ['sign', ['sign-pdf'], 3],
    ['gabung pdf', ['merge-pdf'], 1],
    ['kompres gambar', ['image-compressor'], 1],
    ['ubah pdf ke word', ['pdf-to-word'], 1],
    ['word to pdf', ['word-to-pdf'], 1],
    ['ip', ['my-ip-address'], 3],
    ['epoch', ['unix-timestamp'], 1],
    ['hapus background', ['background-remover'], 1],
    // Partial words while typing
    ['pd', ['merge-pdf', 'split-pdf', 'organize-pdf'], 3],
    ['mer', ['merge-pdf'], 1],
    ['kompr', ['image-compressor', 'pdf-compressor', 'video-compressor'], 3],
];

describe('searchTools', () => {
    it('uses slugs that exist', () => {
        const slugs = new Set(TOOLS.map((tool) => tool.slug));
        for (const [, expected] of CASES) for (const slug of expected) expect(slugs.has(slug), slug).toBe(true);
    });

    it.each(CASES)('"%s" finds %j within the top %i', (query, expected, top) => {
        const slugs = searchTools(query, top).map((tool) => tool.slug);
        expect(
            slugs.some((slug) => expected.includes(slug)),
            `got ${slugs.join(', ') || 'nothing'}`,
        ).toBe(true);
    });

    it('returns nothing for an empty query', () => {
        expect(searchTools('  ')).toEqual([]);
    });
});
