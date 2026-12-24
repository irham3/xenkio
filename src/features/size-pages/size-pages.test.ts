import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PHOTO_RESULTS, PHOTO_SOURCES, SCAN_RESULTS, SCAN_SOURCES, SIZE_PAGES } from './size-pages';

describe('size limit pages', () => {
    it('gives every page its own route, description and text', () => {
        const texts = SIZE_PAGES.flatMap((page) => [...page.intro, ...page.faqs.map((faq) => faq.answer)]);
        expect(new Set(texts).size).toBe(texts.length);
        expect(new Set(SIZE_PAGES.map((page) => page.description)).size).toBe(SIZE_PAGES.length);
        for (const page of SIZE_PAGES) {
            expect(page.description.length, page.slug).toBeLessThanOrEqual(160);
            expect(existsSync(new URL(`../../app/tools/${page.slug}/page.tsx`, import.meta.url)), page.slug).toBe(true);
        }
    });

    it('has a measured result for every test file', () => {
        for (const page of SIZE_PAGES) {
            const isPdf = page.tool === 'pdf-compressor';
            const results = isPdf ? SCAN_RESULTS[page.kb] : PHOTO_RESULTS[page.kb];
            expect(results, page.slug).toHaveLength(isPdf ? SCAN_SOURCES.length : PHOTO_SOURCES.length);
        }
    });
});
