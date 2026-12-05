import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { HashAlgorithm } from '../types';
import { detectAlgorithm, generateHash, verifyHash } from './hash-utils';

// FIPS 180-4 / FIPS 202 / RIPEMD-160 reference digests of "abc".
const ABC = {
    MD5: '900150983cd24fb0d6963f7d28e17f72',
    SHA1: 'a9993e364706816aba3e25717850c26c9cd0d89d',
    SHA224: '23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7',
    SHA256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    SHA384: 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
    SHA512: 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
    SHA3_256: '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532',
    RIPEMD160: '8eb208f7e05d987a9b044a8e98c6b087f15a0bfc',
} as const;

describe('generateHash', () => {
    it('matches the published digests', async () => {
        for (const [algorithm, expected] of Object.entries(ABC)) {
            expect((await generateHash({ algorithm: algorithm as HashAlgorithm, text: 'abc' })).hash, algorithm).toBe(
                expected,
            );
        }
    });

    it('hashes UTF-8, not UTF-16, and the empty string', async () => {
        const text = 'héllo 👋';
        expect((await generateHash({ algorithm: 'SHA256', text })).hash).toBe(
            createHash('sha256').update(text).digest('hex'),
        );
        expect((await generateHash({ algorithm: 'MD5', text: '' })).hash).toBe('d41d8cd98f00b204e9800998ecf8427e');
    });

    it('verifies digests case-insensitively and bcrypt/Argon2 round trips', async () => {
        expect(await verifyHash('abc', ` ${ABC.SHA256.toUpperCase()} `, 'SHA256')).toBe(true);
        expect(await verifyHash('abd', ABC.SHA256, 'SHA256')).toBe(false);
        for (const algorithm of ['BCRYPT', 'ARGON2'] as const) {
            const { hash, error } = await generateHash({ algorithm, text: 'héllo 👋', cost: 4, memory: 1024 });
            expect(error).toBeUndefined();
            expect(detectAlgorithm(hash)).toBe(algorithm);
            expect(await verifyHash('héllo 👋', hash, algorithm)).toBe(true);
            expect(await verifyHash('wrong', hash, algorithm)).toBe(false);
        }
    });

    it('rejects bcrypt input it would silently truncate', async () => {
        expect((await generateHash({ algorithm: 'BCRYPT', text: 'x'.repeat(73), cost: 4 })).error).toMatch(/72 bytes/);
    });
});
