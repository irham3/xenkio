import { describe, expect, it } from 'vitest';
import { buildUtmUrl, getDefaultParams, parseBaseUrl } from './utm-utils';

describe('buildUtmUrl', () => {
    it('replaces old utm params, keeps others and the fragment, and encodes values', () => {
        const url = buildUtmUrl('example.com/p?a=1&utm_source=old#top', {
            ...getDefaultParams(),
            source: 'news letter',
            medium: 'email',
            campaign: 'café & co',
        });
        expect(url).toBe(
            'https://example.com/p?a=1&utm_source=news+letter&utm_medium=email&utm_campaign=caf%C3%A9+%26+co#top',
        );
    });
    it('rejects non-web and half-typed input', () => {
        for (const bad of ['', 'mailto:a@b.co', 'javascript:alert(1)', 'localhostx', 'a b.com'])
            expect(parseBaseUrl(bad)).toBeNull();
        expect(parseBaseUrl('localhost:3000')?.host).toBe('localhost:3000');
    });
});
