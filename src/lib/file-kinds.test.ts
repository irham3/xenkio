import { describe, expect, it } from 'vitest';
import { TOOLS } from '@/data/tools';
import { toolSlug } from '@/lib/tool-slug';
import { KIND_TOOLS, kindOf } from './file-kinds';

describe('file kinds', () => {
    it('only suggests tools that exist', () => {
        const slugs = new Set(TOOLS.map(toolSlug));
        for (const [kind, list] of Object.entries(KIND_TOOLS)) {
            for (const slug of list) expect(slugs.has(slug), `${kind}: ${slug}`).toBe(true);
        }
    });

    it('tells kinds apart by type and by extension', () => {
        expect(kindOf('scan.PDF', 'application/pdf')).toBe('pdf');
        expect(kindOf('photo.jpeg', 'image/jpeg')).toBe('image');
        expect(kindOf('clip.mp4', 'video/mp4')).toBe('video');
        expect(kindOf('notes.md', '')).toBe('text');
        expect(kindOf('data.csv', 'text/csv')).toBe('data');
        expect(kindOf('logo.svg', 'image/svg+xml')).toBe('text');
    });

    it('returns null when it cannot tell', () => {
        expect(kindOf('mystery.xyz', '')).toBeNull();
        expect(kindOf('noextension', '')).toBeNull();
    });
});
