import type { ImageToBase64Result } from '../types';

export const SNIPPET_TYPES = ['data-url', 'raw', 'html', 'css'] as const;
export type SnippetType = (typeof SNIPPET_TYPES)[number];

// Must be a multiple of 3 so each slice encodes to base64 without padding and the pieces concatenate.
const CHUNK_BYTES = 3 * 1024 * 1024;

function readAsDataUrl(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') resolve(reader.result);
            else reject(new Error('Unexpected FileReader result'));
        };
        reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'));
        reader.readAsDataURL(blob);
    });
}

/**
 * Encodes a file to base64 one slice at a time and returns the text as a Blob,
 * so a very large file never has to exist as one JavaScript string.
 */
export async function fileToBase64Blob(file: File, onProgress?: (done: number, total: number) => void): Promise<Blob> {
    const parts: Blob[] = [];
    for (let offset = 0; offset < file.size; offset += CHUNK_BYTES) {
        const dataUrl = await readAsDataUrl(file.slice(offset, offset + CHUNK_BYTES));
        parts.push(new Blob([dataUrl.slice(dataUrl.indexOf(',') + 1)]));
        onProgress?.(Math.min(offset + CHUNK_BYTES, file.size), file.size);
    }
    return new Blob(parts, { type: 'text/plain' });
}

/**
 * Gets image dimensions from an object URL.
 */
export async function getImageDimensions(url: string): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            resolve({ width: img.naturalWidth, height: img.naturalHeight });
        };
        img.onerror = reject;
        img.src = url;
    });
}

/**
 * Formats file size in bytes to a human-readable string.
 */
export function formatBytes(bytes: number, decimals = 2) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/** The four copyable outputs, each built from pieces so the full text is never joined into one string. */
export function buildSnippets(result: ImageToBase64Result): Record<SnippetType, Blob> {
    const alt = result.fileName.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const { dataUrlPrefix, base64 } = result;
    return {
        raw: base64,
        'data-url': new Blob([dataUrlPrefix, base64]),
        html: new Blob([`<img src="${dataUrlPrefix}`, base64, `" alt="${alt}" />`]),
        css: new Blob([`background-image: url("${dataUrlPrefix}`, base64, '");']),
    };
}
