import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { generateHmac, matchesSignature } from './hmac-utils';

// RFC 4231 test cases 1 and 2.
const CASE_1_KEY = '0b'.repeat(20);
const CASE_2_KEY = 'Jefe';
const CASE_2_DATA = 'what do ya want for nothing?';

describe('generateHmac', () => {
    it('matches the RFC 4231 vectors', async () => {
        expect((await generateHmac('Hi There', CASE_1_KEY, 'SHA256', 'Hex', 'Hex')).signature).toBe(
            'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7',
        );
        expect((await generateHmac(CASE_2_DATA, CASE_2_KEY, 'SHA256')).signature).toBe(
            '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
        );
        expect((await generateHmac(CASE_2_DATA, CASE_2_KEY, 'SHA384')).signature).toBe(
            'af45d2e376484031617f78d2b58a6b1b9c7ef464f5a01b47e42ec3736322445e8e2240ca5e69e2c78b3239ecfab21649',
        );
        expect((await generateHmac(CASE_2_DATA, CASE_2_KEY, 'SHA512')).signature).toBe(
            '164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737',
        );
    });

    it('decodes hex and base64 keys, and formats output', async () => {
        const hex = (await generateHmac(CASE_2_DATA, '4a656665', 'SHA256', 'Hex', 'Hex')).signature;
        expect((await generateHmac(CASE_2_DATA, 'SmVmZQ==', 'SHA256', 'Hex', 'Base64')).signature).toBe(hex);
        expect((await generateHmac(CASE_2_DATA, 'SmVmZQ', 'SHA256', 'Hex', 'Base64')).signature).toBe(hex);
        const b64 = (await generateHmac(CASE_2_DATA, CASE_2_KEY, 'SHA256', 'Base64URL')).signature;
        expect(b64).not.toMatch(/[+/=]/);
        expect(Buffer.from(b64, 'base64url').toString('hex')).toBe(hex);
    });

    it('reports bad keys and accepts an empty key', async () => {
        expect((await generateHmac('m', 'zz', 'SHA1', 'Hex', 'Hex')).error).toBeTruthy();
        expect((await generateHmac('m', 'abc', 'SHA1', 'Hex', 'Hex')).error).toBeTruthy();
        expect((await generateHmac('m', '', 'SHA256')).signature).toBe(
            createHmac('sha256', '').update('m').digest('hex'),
        );
    });

    it('matches pasted signatures with or without a prefix', async () => {
        const { signature } = await generateHmac('Hi There', CASE_1_KEY, 'SHA256', 'Hex', 'Hex');
        expect(matchesSignature(signature, `sha256=${signature.toUpperCase()}`, 'Hex')).toBe(true);
        expect(matchesSignature(signature, signature.slice(0, -1) + '0', 'Hex')).toBe(false);
    });
});
