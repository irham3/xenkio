import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { generateTotp, getSecretError } from './totp';
import { exportAccountsToText, parseOtpauthUri } from './export-import';

describe('totp-authenticator', () => {
    it('behaves as specified', () => {
        const base32 = (text: string) => {
            const bits = [...Buffer.from(text)].map((b) => b.toString(2).padStart(8, '0')).join('');
            return (bits.match(/.{1,5}/g) ?? [])
                .map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[parseInt(c.padEnd(5, '0'), 2)])
                .join('');
        };

        // RFC 6238 appendix B.
        const seed = '1234567890'.repeat(7);
        const secrets = {
            SHA1: base32(seed.slice(0, 20)),
            SHA256: base32(seed.slice(0, 32)),
            SHA512: base32(seed.slice(0, 64)),
        };
        const vectors: [number, string, string, string][] = [
            [59, '94287082', '46119246', '90693936'],
            [1111111109, '07081804', '68084774', '25091201'],
            [1111111111, '14050471', '67062674', '99943326'],
            [1234567890, '89005924', '91819424', '93441116'],
            [2000000000, '69279037', '90698825', '38618901'],
            [20000000000, '65353130', '77737706', '47863826'],
        ];
        for (const [time, sha1, sha256, sha512] of vectors) {
            assert.equal(generateTotp(secrets.SHA1, 'SHA1', 8, 30, time * 1000), sha1);
            assert.equal(generateTotp(secrets.SHA256, 'SHA256', 8, 30, time * 1000), sha256);
            assert.equal(generateTotp(secrets.SHA512, 'SHA512', 8, 30, time * 1000), sha512);
        }

        assert.equal(
            generateTotp(secrets.SHA1.toLowerCase().replace(/(.{4})/g, '$1 '), 'SHA1', 6, 30, 59000),
            '287082',
        );
        assert.ok(getSecretError(''));
        assert.ok(getSecretError('A'));
        assert.ok(getSecretError('ABC1'));

        const account = {
            id: '1',
            name: 'work:me @x',
            issuer: '',
            secret: 'JBSWY3DPEHPK3PXP',
            algorithm: 'SHA256',
            digits: 8,
            period: 60,
        } as const;
        for (const issuer of ['', 'My Co', 'a:b']) {
            const uri = exportAccountsToText([{ ...account, issuer }]);
            assert.ok(!uri.includes('+'));
            const { id, ...expected } = { ...account, issuer };
            assert.deepEqual(parseOtpauthUri(uri), expected, id);
        }
        assert.equal(parseOtpauthUri('otpauth://totp/GitHub%3Ame?secret=jbswy3dp').issuer, 'GitHub');
        assert.throws(() => parseOtpauthUri('otpauth://hotp/x?secret=JBSWY3DP'), /TOTP/);
        assert.throws(() => parseOtpauthUri('otpauth://totp/x?secret=JBSWY3DP&algorithm=MD5'), /algorithm/);
    });
});
