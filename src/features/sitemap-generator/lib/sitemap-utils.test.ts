import { describe, expect, it } from 'vitest';
import { buildSitemap, createUrlEntry, MAX_SITEMAP_URLS } from './sitemap-utils';

const entries = (...paths: string[]) => paths.map((p, i) => createUrlEntry(p, `u${i}`));

describe('buildSitemap', () => {
    it('escapes XML, encodes unicode and drops fragments and duplicates', () => {
        const { xml, count, warnings } = buildSitemap({
            baseUrl: 'https://example.com/',
            urls: entries('/a?x=1&y=<2>', '/café', '/a?x=1&y=<2>', '/p#frag', 'https://example.com/p'),
        });
        expect(xml).toContain('<loc>https://example.com/a?x=1&amp;y=%3C2%3E</loc>');
        expect(xml).toContain('<loc>https://example.com/caf%C3%A9</loc>');
        expect(xml).not.toContain('#frag');
        expect(count).toBe(3);
        expect(warnings.join()).toContain('2 duplicate');
    });
    it('rejects non-http schemes', () => {
        const { count, warnings } = buildSitemap({
            baseUrl: 'https://e.com',
            urls: entries('javascript:alert(1)', 'ftp://e.com/x'),
        });
        expect(count).toBe(0);
        expect(warnings.join()).toContain('2 entry');
    });
    it('warns past 50,000 URLs and stays fast', () => {
        const urls = entries(...Array.from({ length: MAX_SITEMAP_URLS + 1 }, (_, i) => `/p${i}`));
        const started = performance.now();
        const { warnings } = buildSitemap({ baseUrl: 'https://e.com', urls });
        expect(warnings.join()).toContain('50,000');
        expect(performance.now() - started).toBeLessThan(3000);
    });
});
