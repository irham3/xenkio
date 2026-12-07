import { Base64Options, Base64Result } from '../types';

export function encodeBytes(bytes: Uint8Array, urlSafe: boolean): string {
    // Chunked so large files do not overflow the argument limit of String.fromCharCode.
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    const base64 = btoa(binary);
    return urlSafe ? base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : base64;
}

/** Encodes a file with the browser's own reader, which keeps a large file from freezing the page. */
export function encodeFile64(file: Blob, urlSafe: boolean): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(reader.error ?? new Error('The file could not be read.'));
        reader.onload = () => {
            const base64 = String(reader.result).slice(String(reader.result).indexOf(',') + 1);
            resolve(urlSafe ? base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : base64);
        };
        reader.readAsDataURL(file);
    });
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
