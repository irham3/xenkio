import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { computeChecksums, verifyChecksum } from './checksum-utils';

describe('checksum-checker', () => {
    it('behaves as specified', async () => {
        const signal = new AbortController().signal;
        // Larger than one chunk, so slicing is covered.
        const bytes = randomBytes(9 * 1024 * 1024 + 7);
        const sums = await computeChecksums(new Blob([bytes]), signal, () => {});
        const node = (algorithm: string) => createHash(algorithm).update(bytes).digest('hex');
        assert.equal(sums.MD5, node('md5'));
        assert.equal(sums.SHA256, node('sha256'));
        assert.equal(sums.SHA512, node('sha512'));
        assert.equal((await computeChecksums(new Blob(['123456789']), signal, () => {})).CRC32, 'cbf43926');
        // A second run must not carry state over from the first.
        assert.equal((await computeChecksums(new Blob([]), signal, () => {})).MD5, 'd41d8cd98f00b204e9800998ecf8427e');

        const upper = sums.SHA256.toUpperCase();
        for (const input of [
            upper,
            `${sums.SHA256}  deadbeef.iso`,
            `SHA256 (a.iso) = ${upper}`,
            upper.replace(/(..)/g, '$1 '),
        ]) {
            assert.deepEqual(verifyChecksum(input, sums), { status: 'match', algorithm: 'SHA256' }, input);
        }
        assert.deepEqual(verifyChecksum('0'.repeat(40), sums), { status: 'mismatch', algorithm: 'SHA1' });
        assert.deepEqual(verifyChecksum('abc', sums), { status: 'unrecognized' });
        // A matching MD5 must not hide a wrong SHA-256.
        assert.deepEqual(verifyChecksum(`${'0'.repeat(64)} ${sums.MD5}`, sums), {
            status: 'mismatch',
            algorithm: 'SHA256',
        });

        const aborted = new AbortController();
        aborted.abort();
        await assert.rejects(computeChecksums(new Blob(['x']), aborted.signal, () => {}));
    });
});
