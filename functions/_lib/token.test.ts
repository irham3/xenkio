import { describe, expect, it } from 'vitest';
import { bearerToken, hashToken, newToken, safeEqual } from './token';

describe('token', () => {
    it('hashes the same token to the same value and different tokens apart', async () => {
        const a = newToken();
        const b = newToken();
        expect(a).not.toBe(b);
        expect(await hashToken(a)).toBe(await hashToken(a));
        expect(await hashToken(a)).not.toBe(await hashToken(b));
    });

    it('compares hashes without length surprises', () => {
        expect(safeEqual('abc', 'abc')).toBe(true);
        expect(safeEqual('abc', 'abd')).toBe(false);
        expect(safeEqual('abc', 'abcd')).toBe(false);
    });

    it('reads a bearer token only in the expected shape', () => {
        const withHeader = (value: string) => new Request('https://x.test', { headers: { Authorization: value } });
        expect(bearerToken(withHeader('Bearer abc'))).toBe('abc');
        expect(bearerToken(withHeader('Basic abc'))).toBeNull();
        expect(bearerToken(new Request('https://x.test'))).toBeNull();
    });
});
