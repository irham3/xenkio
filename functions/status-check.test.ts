import { afterEach, describe, expect, it, vi } from 'vitest';
import { isPublicAddress } from './_lib/public-host';
import { rateLimitClient } from './_lib/rate-limit';
import { followRedirects } from './_lib/redirects';

afterEach(() => vi.unstubAllGlobals());

/** Answers DNS-over-HTTPS from `addresses` and every other request from `sites`. */
function stubNetwork(addresses: Record<string, string>, sites: Record<string, () => Response>) {
    const requested: string[] = [];
    vi.stubGlobal('fetch', (input: URL) => {
        if (input.hostname === 'cloudflare-dns.com') {
            const data = addresses[input.searchParams.get('name') ?? ''];
            const answer = data && input.searchParams.get('type') === 'A' ? [{ type: 1, data }] : [];
            return Promise.resolve(Response.json({ Answer: answer }));
        }
        requested.push(input.href);
        return Promise.resolve(sites[input.href]());
    });
    return requested;
}

const redirect = (to: string) => () => new Response(null, { status: 301, headers: { Location: to } });

describe('status check', () => {
    it('tells public addresses from private and reserved ones', () => {
        for (const address of ['93.184.215.14', '2606:4700::1111']) expect(isPublicAddress(address)).toBe(true);
        const blocked = ['127.0.0.1', '10.1.2.3', '172.31.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1'];
        for (const address of [...blocked, '::1', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '64:ff9b::7f00:1']) {
            expect(isPublicAddress(address), address).toBe(false);
        }
    });

    it('counts an IPv6 subscriber by its /64', () => {
        expect(rateLimitClient('2001:db8:1:2::1')).toBe(rateLimitClient('2001:db8:1:2:ffff:ffff:ffff:ffff'));
        expect(rateLimitClient('2001:db8::1')).toBe('2001:db8:0:0::/64');
        expect(rateLimitClient('203.0.113.9')).toBe('203.0.113.9');
    });

    it('reports every hop of a chain', async () => {
        stubNetwork(
            { 'a.test': '93.184.215.14' },
            { 'http://a.test/': redirect('/next'), 'http://a.test/next': () => new Response('secret body') },
        );
        const chain = await followRedirects(new URL('http://a.test/'));
        expect(chain.error).toBeNull();
        expect(chain.hops.map(({ status, location }) => [status, location])).toEqual([
            [301, 'http://a.test/next'],
            [200, null],
        ]);
        expect(JSON.stringify(chain)).not.toContain('secret body');
    });

    it('never contacts a redirect target that is private', async () => {
        const requested = stubNetwork(
            { 'a.test': '93.184.215.14', 'evil.test': '10.0.0.5' },
            { 'http://a.test/': redirect('http://evil.test/') },
        );
        const chain = await followRedirects(new URL('http://a.test/'));
        expect(chain.error).toMatch(/private or reserved/);
        expect(requested).toEqual(['http://a.test/']);
        expect((await followRedirects(new URL('http://2130706433/'))).hops).toEqual([]);
    });
});
