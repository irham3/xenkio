import type { BatchJob } from '@/hooks/use-batch';
import type { ImageToBase64Result, SnippetFormat } from '../types';

/**
 * Converts a File object to a Base64 string (Data URL).
 */
export async function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') resolve(reader.result);
            else reject(new Error('Unexpected FileReader result'));
        };
        reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'));
        reader.readAsDataURL(file);
    });
}

/**
 * Extracts the raw Base64 string from a Data URL.
 */
export function getRawBase64(dataUrl: string): string {
    return dataUrl.slice(dataUrl.indexOf(',') + 1);
}

/**
 * Gets image dimensions through a short-lived object URL, so a large file is not decoded from its Base64 text.
 */
export async function getImageDimensions(file: Blob): Promise<{ width: number; height: number }> {
    const url = URL.createObjectURL(file);
    try {
        return await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
            img.onerror = reject;
            img.src = url;
        });
    } finally {
        URL.revokeObjectURL(url);
    }
}

/** Reads one image into a data URL and measures it. Throws an Error with a user-facing message. */
export async function convertImage(file: File, { signal }: BatchJob): Promise<ImageToBase64Result> {
    let dataUrl: string;
    try {
        dataUrl = await fileToDataUrl(file);
    } catch {
        throw new Error('This image could not be read.');
    }
    signal.throwIfAborted();
    const dimensions = await getImageDimensions(file).catch(() => undefined);
    return { dataUrl, fileName: file.name, fileSize: file.size, mimeType: file.type, dimensions };
}

/** The text a copy button puts on the clipboard for one output format. */
export function snippetFor(result: ImageToBase64Result, format: SnippetFormat): string {
    switch (format) {
        case 'raw':
            return getRawBase64(result.dataUrl);
        case 'html': {
            const alt = result.fileName.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
            return `<img src="${result.dataUrl}" alt="${alt}" />`;
        }
        case 'css':
            return `background-image: url("${result.dataUrl}");`;
        default:
            return result.dataUrl;
    }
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
