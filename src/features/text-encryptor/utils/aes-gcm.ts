import { gcm } from '@noble/ciphers/aes.js';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';

// WebCrypto is missing on plain HTTP, so each step falls back to the same algorithm in JavaScript.
const PREFIX = 'xk1.';
// OWASP 2023 minimum for PBKDF2-HMAC-SHA256. Part of the format: changing it needs a new prefix.
const ITERATIONS = 600_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;
const TAG_BYTES = 16;

export const bytesToBase64 = (bytes: Uint8Array): string => {
    // Chunked so large messages do not overflow the argument limit of String.fromCharCode.
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
};

export const base64ToBytes = (text: string) => Uint8Array.from(atob(text.replace(/\s+/g, '')), (c) => c.charCodeAt(0));

export const derivePbkdf2 = async (
    passphrase: string,
    salt: Uint8Array<ArrayBuffer>,
    iterations: number,
    length: number,
) => {
    if (!crypto.subtle) return pbkdf2Async(sha256, passphrase, salt, { c: iterations, dkLen: length });
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, [
        'deriveBits',
    ]);
    const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
        material,
        length * 8,
    );
    return new Uint8Array(bits);
};

async function aesGcm(
    mode: 'encrypt' | 'decrypt',
    passphrase: string,
    salt: Uint8Array<ArrayBuffer>,
    iv: Uint8Array<ArrayBuffer>,
    data: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array> {
    const bits = await derivePbkdf2(passphrase, salt, ITERATIONS, 32);
    if (!crypto.subtle) return gcm(bits, iv)[mode](data);
    const key = await crypto.subtle.importKey('raw', new Uint8Array(bits), 'AES-GCM', false, [mode]);
    return new Uint8Array(await crypto.subtle[mode]({ name: 'AES-GCM', iv }, key, data));
}

export const isAesGcmMessage = (text: string) => text.trim().startsWith(PREFIX);

/** Output: "xk1." + base64(salt[16] | iv[12] | ciphertext+tag). */
export const encryptAesGcm = async (plaintext: string, passphrase: string): Promise<string> => {
    const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
    const sealed = await aesGcm('encrypt', passphrase, salt, iv, new TextEncoder().encode(plaintext));

    const packed = new Uint8Array(SALT_BYTES + IV_BYTES + sealed.length);
    packed.set(salt);
    packed.set(iv, SALT_BYTES);
    packed.set(sealed, SALT_BYTES + IV_BYTES);
    return PREFIX + bytesToBase64(packed);
};

export const decryptAesGcm = async (message: string, passphrase: string): Promise<string> => {
    const packed = base64ToBytes(message.trim().slice(PREFIX.length));
    if (packed.length < SALT_BYTES + IV_BYTES + TAG_BYTES) {
        throw new Error('The encrypted text is incomplete.');
    }
    const opened = await aesGcm(
        'decrypt',
        passphrase,
        packed.slice(0, SALT_BYTES),
        packed.slice(SALT_BYTES, SALT_BYTES + IV_BYTES),
        packed.slice(SALT_BYTES + IV_BYTES),
    );
    return new TextDecoder().decode(opened);
};
