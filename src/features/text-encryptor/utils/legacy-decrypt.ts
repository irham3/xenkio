// Decrypt-only support for messages made by earlier versions of this tool. These formats
// carry no authentication tag and are never used to encrypt anymore.
import type CryptoJSModule from 'crypto-js';
import { chacha20poly1305 } from '@noble/ciphers/chacha.js';
import { base64ToBytes, derivePbkdf2 } from './aes-gcm';
import type { LegacyAlgorithm } from './legacy-algorithms';

const ITERATIONS = 100_000;
const SALT_BYTES = 16;

// Key and IV sizes in bytes, as the old encryptor derived them.
const CRYPTOJS_SIZES: Record<Exclude<LegacyAlgorithm, 'ChaCha20'>, { key: number; iv: number }> = {
    AES: { key: 32, iv: 16 },
    TripleDES: { key: 24, iv: 8 },
    DES: { key: 8, iv: 8 },
    Rabbit: { key: 32, iv: 8 },
    RC4: { key: 32, iv: 0 },
    RC4Drop: { key: 32, iv: 0 },
};

const toWords = (CryptoJS: typeof CryptoJSModule, bytes: Uint8Array) =>
    CryptoJS.enc.Hex.parse(Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(''));

export const decryptLegacy = async (
    message: string,
    algorithm: LegacyAlgorithm,
    passphrase: string,
    drop = 768,
): Promise<string> => {
    const packed = base64ToBytes(message);
    if (packed.length <= SALT_BYTES) throw new Error('The encrypted text is incomplete.');
    const salt = packed.slice(0, SALT_BYTES);

    if (algorithm === 'ChaCha20') {
        // Layout: salt[16] | nonce[12] | ciphertext+tag
        const key = await derivePbkdf2(passphrase, salt, ITERATIONS, 32);
        const cipher = chacha20poly1305(key, packed.slice(SALT_BYTES, SALT_BYTES + 12));
        return new TextDecoder().decode(cipher.decrypt(packed.slice(SALT_BYTES + 12)));
    }

    // crypto-js is only needed for these old formats, so it loads on first use.
    const { default: CryptoJS } = await import('crypto-js');
    const spec = CRYPTOJS_SIZES[algorithm];
    const derived = await derivePbkdf2(passphrase, salt, ITERATIONS, spec.key + spec.iv);
    const options = {
        iv: spec.iv > 0 ? toWords(CryptoJS, derived.slice(spec.key)) : undefined,
        drop,
    };
    const decrypted = CryptoJS[algorithm].decrypt(
        CryptoJS.lib.CipherParams.create({ ciphertext: toWords(CryptoJS, packed.slice(SALT_BYTES)) }),
        toWords(CryptoJS, derived.slice(0, spec.key)),
        options,
    );
    const text = decrypted.toString(CryptoJS.enc.Utf8);
    if (!text) throw new Error('Decryption failed.');
    return text;
};
