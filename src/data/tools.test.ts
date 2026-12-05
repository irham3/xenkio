import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TOOLS, getTool } from './tools';

describe('tool registry', () => {
    it('has unique ids and slugs', () => {
        expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length);
        expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(TOOLS.length);
    });

    it('points every href at its slug and every slug at a route', () => {
        for (const tool of TOOLS) {
            expect(tool.href).toBe(`/tools/${tool.slug}`);
            expect(existsSync(new URL(`../app/tools/${tool.slug}/page.tsx`, import.meta.url)), tool.slug).toBe(true);
        }
    });

    it('throws for an unknown slug', () => {
        expect(() => getTool('does-not-exist')).toThrow(/does-not-exist/);
    });
});
