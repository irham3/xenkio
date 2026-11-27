import { createHMAC } from 'hash-wasm';
import { constantTimeEqual, DIGESTS, type DigestAlgorithm } from '../../hash-generator/lib/digests';

export type HmacAlgorithm = DigestAlgorithm;
export const KEY_ENCODINGS = ['Text', 'Hex', 'Base64'] as const;
export type KeyEncoding = (typeof KEY_ENCODINGS)[number];
export const OUTPUT_FORMATS = ['Hex', 'Base64', 'Base64URL'] as const;
export type OutputFormat = (typeof OUTPUT_FORMATS)[number];

export interface HmacResult {
    signature: string;
    error?: string;
}

function decodeKey(secret: string, encoding: KeyEncoding): Uint8Array {
    if (encoding === 'Text') return new TextEncoder().encode(secret);

    const compact = secret.replace(/\s+/g, '');
    if (encoding === 'Hex') {
        if (compact.length % 2 !== 0 || /[^0-9a-f]/i.test(compact)) {
            throw new Error('The key is not valid hex.');
        }
        return Uint8Array.from({ length: compact.length / 2 }, (_, i) =>
            parseInt(compact.slice(i * 2, i * 2 + 2), 16));
    }

    try {
        return Uint8Array.from(atob(compact.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    } catch {
        throw new Error('The key is not valid Base64.');
    }
}

const encodeSignature = (bytes: Uint8Array, format: OutputFormat): string => {
    if (format === 'Hex') return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    const base64 = btoa(String.fromCharCode(...bytes));
    return format === 'Base64'
        ? base64
        : base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export async function generateHmac(
    message: string,
    secret: string,
    algorithm: HmacAlgorithm,
    format: OutputFormat = 'Hex',
    keyEncoding: KeyEncoding = 'Text',
): Promise<HmacResult> {
    if (!message && !secret) return { signature: '' };

    try {
        const hmac = await createHMAC(DIGESTS[algorithm](), decodeKey(secret, keyEncoding));
        const bytes = hmac.init().update(message).digest('binary');
        return { signature: encodeSignature(bytes, format) };
    } catch (error) {
        return { signature: '', error: error instanceof Error ? error.message : 'Generation failed' };
    }
}

/** Compares against a pasted signature, with or without a "sha256=" style prefix. */
export function matchesSignature(signature: string, expected: string, format: OutputFormat): boolean {
    const value = expected.trim().replace(/^(md5|sha[0-9_-]+|ripemd160)=/i, '');
    return constantTimeEqual(signature, format === 'Hex' ? value.toLowerCase() : value);
}
