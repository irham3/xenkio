import { describe, expect, it } from 'vitest';
import { joinTxtChunks, toQueryName } from './dns-utils';

describe('dns input', () => {
    it('normalizes domains, URLs and IDNs', () => {
        expect(toQueryName('  https://user@Example.COM:8080/path?q#h ', 'A')).toBe('example.com');
        expect(toQueryName('bücher.de', 'A')).toBe('xn--bcher-kva.de');
    });
    it('builds reverse names and demands PTR for IPs', () => {
        expect(toQueryName('1.2.3.4', 'PTR')).toBe('4.3.2.1.in-addr.arpa');
        expect(toQueryName('2001:db8::1', 'PTR')).toBe(
            `${[...'20010db8000000000000000000000001'].reverse().join('.')}.ip6.arpa`,
        );
        expect(() => toQueryName('1.2.3.4', 'A')).toThrow(/PTR/);
    });
    it('rejects junk', () => {
        for (const bad of ['', 'localhost', 'a..b', '-a.com', '1.2.3', 'a b.com'])
            expect(() => toQueryName(bad, 'A')).toThrow();
    });
    it('joins quoted TXT chunks', () => {
        expect(joinTxtChunks('"v=spf1 " "include:x"')).toBe('v=spf1 include:x');
        expect(joinTxtChunks('"a\\"b"')).toBe('a"b');
    });
});
