import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import CryptoJS from 'crypto-js';
import { bytesToBase64, decryptAesGcm, derivePbkdf2, encryptAesGcm } from './aes-gcm';
import { decryptLegacy } from './legacy-decrypt';
import { decryptWithPrivateKey, encryptWithPublicKey, generateKeyPair } from './openpgp-utils';

describe('text-encryptor', () => {
    it('behaves as specified', async () => {
        const message = 'héllo 👋 '.repeat(20_000);

        const sealed = await encryptAesGcm(message, 'pässword');
        assert.equal(await decryptAesGcm(`  ${sealed}\n`, 'pässword'), message);
        assert.notEqual(sealed, await encryptAesGcm(message, 'pässword'));
        await assert.rejects(decryptAesGcm(sealed, 'wrong'));
        const tampered = sealed.slice(0, -6) + (sealed.at(-6) === 'A' ? 'B' : 'A') + sealed.slice(-5);
        await assert.rejects(decryptAesGcm(tampered, 'pässword'));

        // Old format: salt[16] | AES-CBC ciphertext, key and IV from PBKDF2 with 100k rounds.
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const derived = await derivePbkdf2('old', salt, 100_000, 48);
        const hex = (bytes: Uint8Array) => CryptoJS.enc.Hex.parse(Buffer.from(bytes).toString('hex'));
        const legacy = CryptoJS.AES.encrypt('legacy text', hex(derived.slice(0, 32)), { iv: hex(derived.slice(32)) });
        const body = Buffer.from(legacy.ciphertext.toString(CryptoJS.enc.Hex), 'hex');
        const packed = bytesToBase64(new Uint8Array([...salt, ...body]));
        assert.equal(await decryptLegacy(packed, 'AES', 'old'), 'legacy text');

        const keys = await generateKeyPair('ECC', { name: 'Test', email: 'test@example.com' }, 'secret');
        const armored = await encryptWithPublicKey('pgp text', keys.publicKey);
        assert.equal(await decryptWithPrivateKey(armored, keys.privateKey, 'secret'), 'pgp text');
    });
});
