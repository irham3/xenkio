import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { exportJWK, exportPKCS8, exportSPKI, generateKeyPair } from 'jose';
import { describeTiming, normalizeToken, signToken, verifySignature } from './jwt';

describe('jwt-debugger', () => {
    it('behaves as specified', async () => {
        const secret = { key: 'sécret', isBase64Secret: false };
        const token = await signToken('{"sub":"1","exp":1}', 'HS256', secret);
        await verifySignature(normalizeToken(`Bearer ${token}\n`), secret);
        await assert.rejects(verifySignature(token, { key: 'other', isBase64Secret: false }));
        await verifySignature(token, { key: Buffer.from('sécret').toString('base64'), isBase64Secret: true });
        await assert.rejects(signToken('[1]', 'HS256', secret));

        const pair = await generateKeyPair('RS256', { extractable: true });
        const publicKey = { key: await exportSPKI(pair.publicKey), isBase64Secret: false };
        const signed = await signToken('{"a":1}', 'RS256', {
            key: await exportPKCS8(pair.privateKey),
            isBase64Secret: false,
        });
        await verifySignature(signed, publicKey);
        await assert.rejects(verifySignature(token, publicKey), /shared secret/);
        const publicJwk = JSON.stringify(await exportJWK(pair.publicKey));
        await assert.rejects(verifySignature(token, { key: publicJwk, isBase64Secret: false }), /shared secret/);
        const unsigned = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${signed.split('.')[1]}.`;
        await assert.rejects(verifySignature(unsigned, secret), /not signed/);

        assert.equal(describeTiming({ exp: 10 }, 20)?.isActive, false);
        assert.equal(describeTiming({ nbf: 30 }, 20)?.isActive, false);
        assert.equal(describeTiming({ exp: 30 }, 20)?.isActive, true);
    });
});
