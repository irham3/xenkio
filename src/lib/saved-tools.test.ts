import { describe, expect, it } from 'vitest';
import { cleanSlugs, moveSlug, parseSlugs, pushRecent, toggleFavorite } from './saved-tools';

const valid = new Set(['a', 'b', 'c']);

describe('saved tools', () => {
    it('moves a slug one place and stops at the ends', () => {
        expect(moveSlug(['a', 'b', 'c'], 'c', -1)).toEqual(['a', 'c', 'b']);
        expect(moveSlug(['a', 'b'], 'a', -1)).toEqual(['a', 'b']);
        expect(moveSlug(['a', 'b'], 'b', 1)).toEqual(['a', 'b']);
    });

    it('drops unknown slugs, duplicates and non-strings', () => {
        expect(cleanSlugs(['a', 'x', 'a', 3, null, 'b'], valid)).toEqual(['a', 'b']);
        expect(cleanSlugs({ a: 1 }, valid)).toEqual([]);
    });

    it('never throws on bad stored text', () => {
        expect(parseSlugs(null, valid)).toEqual([]);
        expect(parseSlugs('{not json', valid)).toEqual([]);
        expect(parseSlugs('"a"', valid)).toEqual([]);
        expect(parseSlugs('["c","a"]', valid)).toEqual(['c', 'a']);
    });

    it('moves a visited tool to the front and respects the limit', () => {
        expect(pushRecent(['a', 'b', 'c'], 'c')).toEqual(['c', 'a', 'b']);
        expect(pushRecent(['a', 'b'], 'c', 2)).toEqual(['c', 'a']);
    });

    it('toggles a favorite on and off', () => {
        const added = toggleFavorite(['a'], 'b');
        expect(added).toEqual(['a', 'b']);
        expect(toggleFavorite(added, 'a')).toEqual(['b']);
    });
});
