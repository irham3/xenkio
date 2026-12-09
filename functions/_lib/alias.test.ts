import { describe, expect, it } from 'vitest';
import { aliasFromPath, randomAlias, validateAlias, validateDestination } from './alias';

describe('validateAlias', () => {
    it('accepts hyphens and other URL-safe characters', () => {
        expect(validateAlias('promo-natal').ok).toBe(true);
        expect(validateAlias('a.b_c~d').ok).toBe(true);
        expect(validateAlias('x').ok).toBe(true);
    });

    it('accepts non-ASCII aliases', () => {
        expect(validateAlias('kopi-pagi-☕').ok).toBe(true);
    });

    it('refuses what cannot work in one path segment', () => {
        for (const alias of ['', 'a/b', 'a?b', 'a#b', 'a\\b', 'a\nb', '.', '..']) {
            expect(validateAlias(alias).ok).toBe(false);
        }
    });

    it('refuses aliases over 200 characters', () => {
        expect(validateAlias('a'.repeat(200)).ok).toBe(true);
        expect(validateAlias('a'.repeat(201)).ok).toBe(false);
    });
});

describe('validateDestination', () => {
    it('accepts http and https URLs', () => {
        expect(validateDestination('https://example.com/a?b=c#d').ok).toBe(true);
        expect(validateDestination('http://localhost:3000').ok).toBe(true);
    });

    it('refuses other schemes, credentials and junk', () => {
        for (const url of [
            'javascript:alert(1)',
            'data:text/html,hi',
            'ftp://x.com',
            'https://u:p@x.com',
            'nope',
            '',
        ]) {
            expect(validateDestination(url).ok).toBe(false);
        }
    });
});

describe('aliasFromPath', () => {
    it('decodes percent escapes and normalises Unicode', () => {
        expect(aliasFromPath('/s/promo-natal', '/s/')).toBe('promo-natal');
        expect(aliasFromPath('/s/kopi%20pagi', '/s/')).toBe('kopi pagi');
        expect(aliasFromPath('/s/é', '/s/')).toBe('é');
    });

    it('returns null for a missing, nested or broken alias', () => {
        for (const path of ['/s/', '/s/a/b', '/s/%E0%A4%A', '/other/x']) {
            expect(aliasFromPath(path, '/s/')).toBeNull();
        }
    });
});

describe('randomAlias', () => {
    it('makes 7 lowercase letters or digits', () => {
        expect(randomAlias()).toMatch(/^[a-z0-9]{7}$/);
    });
});
