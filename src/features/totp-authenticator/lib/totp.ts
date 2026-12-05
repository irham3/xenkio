import { sha1 } from '@noble/hashes/legacy.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { hmac } from '@noble/hashes/hmac.js';
import {
    MAX_PERIOD_SECONDS,
    TOTP_ALGORITHMS,
    TOTP_DIGITS,
    type TotpAccount,
    type TotpAlgorithm,
    type TotpDigits,
} from '../types';

const BASE32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const HASHES = { SHA1: sha1, SHA256: sha256, SHA512: sha512 };

/** Uppercases and drops the spaces and dashes services print between groups. */
export function normalizeSecret(secret: string): string {
    return secret.toUpperCase().replace(/[\s-]/g, '').replace(/=+$/, '');
}

export function decodeBase32(input: string): Uint8Array {
    const bytes: number[] = [];
    let buffer = 0;
    let bits = 0;

    for (const char of normalizeSecret(input)) {
        const value = BASE32_CHARS.indexOf(char);
        if (value === -1) throw new Error(`Invalid base32 character: ${char}`);
        buffer = ((buffer << 5) | value) & 0xfff;
        bits += 5;
        if (bits >= 8) {
            bits -= 8;
            bytes.push((buffer >> bits) & 0xff);
        }
    }

    // An empty key would still produce plausible-looking codes.
    if (bytes.length === 0) throw new Error('Secret key is too short');
    return new Uint8Array(bytes);
}

/** Returns why the secret cannot be used, or null when it can. */
export function getSecretError(secret: string): string | null {
    try {
        decodeBase32(secret);
        return null;
    } catch (error) {
        return error instanceof Error ? error.message : 'Invalid secret key';
    }
}

export function isTotpAlgorithm(value: unknown): value is TotpAlgorithm {
    return TOTP_ALGORITHMS.some((algorithm) => algorithm === value);
}

export function isTotpDigits(value: unknown): value is TotpDigits {
    return TOTP_DIGITS.some((digits) => digits === value);
}

export function isTotpPeriod(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_PERIOD_SECONDS;
}

/** Guards entries read back from storage. */
export function isTotpAccount(value: unknown): value is TotpAccount {
    return (
        typeof value === 'object' &&
        value !== null &&
        'id' in value &&
        typeof value.id === 'string' &&
        'name' in value &&
        typeof value.name === 'string' &&
        'issuer' in value &&
        typeof value.issuer === 'string' &&
        'secret' in value &&
        typeof value.secret === 'string' &&
        'algorithm' in value &&
        isTotpAlgorithm(value.algorithm) &&
        'digits' in value &&
        isTotpDigits(value.digits) &&
        'period' in value &&
        isTotpPeriod(value.period)
    );
}

export function generateTotp(
    secret: string,
    algorithm: TotpAlgorithm,
    digits: TotpDigits,
    period: number,
    timeMs: number = Date.now(),
): string {
    const counter = new Uint8Array(8);
    new DataView(counter.buffer).setBigUint64(0, BigInt(Math.floor(timeMs / 1000 / period)));
    const digest = hmac(HASHES[algorithm], decodeBase32(secret), counter);
    const offset = digest[digest.length - 1] & 0x0f;
    const code = new DataView(digest.buffer, digest.byteOffset).getUint32(offset) & 0x7fffffff;
    return String(code % 10 ** digits).padStart(digits, '0');
}

export function getRemainingSeconds(period: number, timeMs: number): number {
    return period - (Math.floor(timeMs / 1000) % period);
}
