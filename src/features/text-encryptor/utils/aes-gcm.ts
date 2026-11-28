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

export const base64ToBytes = (text: string) =>
    Uint8Array.from(atob(text.replace(/\s+/g, '')), (c) => c.charCodeAt(0));

export const derivePbkdf2 = async (
    passphrase: string,
    salt: BufferSource,
    iterations: number,
    length: number,
) => {
    const material = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(passphrase),
        'PBKDF2',
        false,
        ['deriveBits'],
    );
    const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
        material,
        length * 8,
    );
    return new Uint8Array(bits);
};

const deriveAesKey = async (passphrase: string, salt: BufferSource) =>
    crypto.subtle.importKey(
        'raw',
        await derivePbkdf2(passphrase, salt, ITERATIONS, 32),
        'AES-GCM',
        false,
        ['encrypt', 'decrypt'],
    );

export const isAesGcmMessage = (text: string) => text.trim().startsWith(PREFIX);

/** Output: "xk1." + base64(salt[16] | iv[12] | ciphertext+tag). */
export const encryptAesGcm = async (plaintext: string, passphrase: string): Promise<string> => {
    const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
    const key = await deriveAesKey(passphrase, salt);
    const sealed = new Uint8Array(
        await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext)),
    );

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
    const key = await deriveAesKey(passphrase, packed.slice(0, SALT_BYTES));
    const opened = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: packed.slice(SALT_BYTES, SALT_BYTES + IV_BYTES) },
        key,
        packed.slice(SALT_BYTES + IV_BYTES),
    );
    return new TextDecoder().decode(opened);
};
