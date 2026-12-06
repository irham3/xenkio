import { Base64Options, Base64Result } from '../types';
import { FILE_CHUNK_BYTES } from '../constants';

export function encodeBytes(bytes: Uint8Array, urlSafe: boolean): string {
    // Chunked so large files do not overflow the argument limit of String.fromCharCode.
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    const base64 = btoa(binary);
    return urlSafe ? base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : base64;
}

/**
 * Encodes a file slice by slice and returns the Base64 text as a Blob, so neither the file nor
 * the (a third larger) result is ever held as one string or one buffer.
 */
export async function encodeBlob(file: Blob, urlSafe: boolean, chunkBytes = FILE_CHUNK_BYTES): Promise<Blob> {
    const parts: string[] = [];
    for (let offset = 0; offset < file.size; offset += chunkBytes) {
        const bytes = new Uint8Array(await file.slice(offset, offset + chunkBytes).arrayBuffer());
        parts.push(encodeBytes(bytes, urlSafe));
        await new Promise((resolve) => setTimeout(resolve));
    }
    return new Blob(parts, { type: 'text/plain' });
}

/** Accepts standard and URL-safe Base64, with or without padding, line breaks or a data: prefix. */
export function decodeBase64(input: string) {
    // One bounded scan up to the first comma; a single regex with nested "[^,]*" backtracks cubically.
    const header = /^\s*data:([^,]*),/i.exec(input);
    const mimeType = header && /;base64$/i.test(header[1]) ? header : null;
    const body = (mimeType ? input.slice(mimeType[0].length) : input)
        .replace(/\s+/g, '')
        .replace(/-/g, '+')
        .replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
    return { bytes, mimeType: mimeType?.[1].split(';')[0] || 'application/octet-stream' };
}

export function processBase64({ mode, input, urlSafe }: Base64Options): Base64Result {
    const base = { output: '', mode, inputLength: input.length, outputLength: 0 };

    if (mode === 'encode') {
        const output = encodeBytes(new TextEncoder().encode(input), urlSafe);
        return { ...base, output, outputLength: output.length };
    }

    let decoded: ReturnType<typeof decodeBase64>;
    try {
        decoded = decodeBase64(input);
    } catch {
        return { ...base, error: 'Invalid Base64 string. Please check your input.' };
    }

    try {
        const output = new TextDecoder('utf-8', { fatal: true }).decode(decoded.bytes);
        return { ...base, output, outputLength: output.length, file: decoded };
    } catch {
        return {
            ...base,
            file: decoded,
            error: 'This is binary data, not UTF-8 text. Download it as a file instead.',
        };
    }
}
