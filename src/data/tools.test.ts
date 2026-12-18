import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TOOLS, getTool, relatedTools } from './tools';

describe('tool registry', () => {
    // The slug is the only identifier: two branches cannot both take "the next number".
    it('has unique slugs that match their routes', () => {
        for (const tool of TOOLS) expect(tool.href).toBe(`/tools/${tool.slug}`);
        expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(TOOLS.length);
    });

    it('points every href at its slug and every slug at a route', () => {
        for (const tool of TOOLS) {
            expect(tool.href).toBe(`/tools/${tool.slug}`);
            expect(existsSync(new URL(`../app/tools/${tool.slug}/page.tsx`, import.meta.url)), tool.slug).toBe(true);
        }
    });

    it('links every tool with a category neighbour from some related list', () => {
        const linked = new Set(TOOLS.flatMap((tool) => relatedTools(tool, 8).map((entry) => entry.slug)));
        const alone = TOOLS.filter((tool) => relatedTools(tool, 8).length === 0);
        expect(linked.size).toBe(TOOLS.length - alone.length);
    });

    it('lists companion tools first, once each', () => {
        const slugs = relatedTools(getTool('auto-trim'), 8).map((entry) => entry.slug);
        expect(slugs.slice(0, 3)).toEqual(['jump-cut', 'video-editor', 'slow-motion']);
        expect(new Set(slugs).size).toBe(slugs.length);
    });

    it('throws for an unknown slug', () => {
        expect(() => getTool('does-not-exist')).toThrow(/does-not-exist/);
    });
});
