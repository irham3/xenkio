import { describe, expect, it } from 'vitest';
import { parseUserAgent } from './ua-parser';

describe('parseUserAgent', () => {
    it('tells Edge from Chrome and Safari from Chrome', () => {
        const edge = parseUserAgent(
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0',
        );
        expect([edge.browser.name, edge.browser.majorVersion, edge.os.name, edge.engine.name]).toEqual([
            'Microsoft Edge',
            '130',
            'Windows',
            'Blink',
        ]);
        const safari = parseUserAgent(
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
        );
        expect([safari.browser.name, safari.browser.version, safari.os.name]).toEqual(['Safari', '18.1', 'macOS']);
    });
    it('flags bots but not CUBOT phones, and survives garbage', () => {
        expect(parseUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1)').isBot).toBe(true);
        expect(
            parseUserAgent('Mozilla/5.0 (Linux; Android 11; CUBOT NOTE 20) Chrome/130.0 Mobile Safari/537.36').isBot,
        ).toBe(false);
        expect(parseUserAgent('x'.repeat(100_000)).browser.name).toBe('Unknown');
    });
});
