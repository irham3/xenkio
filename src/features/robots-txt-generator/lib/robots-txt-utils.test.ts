import { describe, expect, it } from 'vitest';
import { configToRobotsTxt } from './robots-txt-utils';

const rule = (userAgent: string, allow: string[], disallow: string[], crawlDelay?: number) => ({
    id: userAgent,
    userAgent,
    allow,
    disallow,
    crawlDelay,
});

describe('configToRobotsTxt', () => {
    it('merges groups per agent and writes sitemaps last', () => {
        const txt = configToRobotsTxt({
            rules: [rule('*', ['/'], ['/a']), rule('GoogleBot', [], ['/x']), rule('googlebot', [], ['/y'])],
            sitemaps: ['https://e.com/s.xml', 'https://e.com/s.xml', 'ftp://bad'],
        });
        expect(txt).toBe(
            'User-agent: *\nDisallow: /a\nAllow: /\n\nUser-agent: GoogleBot\nDisallow: /x\nDisallow: /y\n\nSitemap: https://e.com/s.xml\n',
        );
    });
    it('cannot be split into extra directives or comments', () => {
        const txt = configToRobotsTxt({
            rules: [rule('*\nUser-agent: evil', [], ['/a b#c\nDisallow: /'])],
            sitemaps: [],
        });
        expect(txt).toBe('User-agent: *User-agent: evil\nDisallow: /a%20b%23cDisallow:%20/\n');
    });
    it('keeps an agent with no paths as an empty Disallow', () => {
        expect(configToRobotsTxt({ rules: [rule('Bingbot', [], [])], sitemaps: [] })).toBe(
            'User-agent: Bingbot\nDisallow:\n',
        );
    });
});
