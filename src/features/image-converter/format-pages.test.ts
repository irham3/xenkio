import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FORMAT_PAGES } from './format-pages';

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

describe('format entry pages', () => {
    it('has unique slugs and descriptions under 160 characters', () => {
        expect(new Set(FORMAT_PAGES.map((p) => p.slug)).size).toBe(FORMAT_PAGES.length);
        expect(new Set(FORMAT_PAGES.map((p) => p.description)).size).toBe(FORMAT_PAGES.length);
        for (const page of FORMAT_PAGES) expect(page.description.length, page.slug).toBeLessThanOrEqual(160);
    });

    it('gives every page 150 words of its own text and 3 questions', () => {
        for (const page of FORMAT_PAGES) {
            expect(words(page.intro.join(' ')), page.slug).toBeGreaterThanOrEqual(150);
            expect(page.faqs, page.slug).toHaveLength(3);
        }
        const all = FORMAT_PAGES.flatMap((p) => p.intro);
        expect(new Set(all).size).toBe(all.length);
    });

    it('has a route folder for every page', () => {
        for (const page of FORMAT_PAGES) {
            expect(existsSync(new URL(`../../app/tools/${page.slug}/page.tsx`, import.meta.url)), page.slug).toBe(true);
        }
    });
});
