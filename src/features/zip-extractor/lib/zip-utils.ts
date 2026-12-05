import JSZip from 'jszip';
import { ZipFileEntry } from '../types';

export const MAX_ARCHIVE_BYTES = 1024 ** 3;
// A browser tab cannot reliably hold more than this for a single extracted file.
export const MAX_ENTRY_BYTES = 1024 ** 3;

// Code page 437, bytes 0x80-0xFF: the ZIP default for names without the UTF-8 flag.
const CP437_HIGH =
    'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00a0';

export function decodeFileName(input: string[] | Uint8Array): string {
    const bytes = Array.isArray(input) ? Uint8Array.from(input, (c) => c.charCodeAt(0)) : input;
    try {
        // Many archivers write UTF-8 names without setting the flag.
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
        return Array.from(bytes, (b) => (b < 128 ? String.fromCharCode(b) : CP437_HIGH[b - 128])).join('');
    }
}

// Control characters and bidi overrides can disguise a file's real extension.
const UNSAFE_CHARACTERS = /[\u0000-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

export function displayName(path: string): string {
    return path.replace(UNSAFE_CHARACTERS, '');
}

function pathSegments(path: string): string[] {
    return displayName(path)
        .split(/[\\/]/)
        .filter((segment) => segment !== '' && segment !== '.' && segment !== '..');
}

/**
 * Flat download names for a batch. Files that share a name keep their folders
 * in the name ("a_b_file.txt") so they stay distinguishable.
 */
export function downloadNames(paths: string[]): string[] {
    const segments = paths.map(pathSegments);
    const baseName = (parts: string[]) => parts[parts.length - 1] ?? 'file';
    const counts = new Map<string, number>();
    segments.forEach((parts) => {
        const key = baseName(parts).toLowerCase();
        counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return segments.map((parts) =>
        (counts.get(baseName(parts).toLowerCase()) ?? 0) > 1 ? parts.join('_') : baseName(parts),
    );
}

function declaredSize(file: JSZip.JSZipObject): number | undefined {
    // JSZip keeps the central directory sizes on a private field.
    if (!('_data' in file)) return undefined;
    const data = file._data;
    if (typeof data !== 'object' || data === null || !('uncompressedSize' in data)) return undefined;
    return typeof data.uncompressedSize === 'number' ? data.uncompressedSize : undefined;
}

/** Reads the archive's directory only; file contents are decompressed on demand. */
export async function readArchive(file: Blob): Promise<ZipFileEntry[]> {
    const zip = await JSZip.loadAsync(file, { decodeFileName });
    return Object.values(zip.files)
        .map((source) => ({
            name: downloadNames([source.name])[0],
            path: source.name,
            size: source.dir ? undefined : declaredSize(source),
            isDirectory: source.dir,
            source,
        }))
        .sort((a, b) => Number(b.isDirectory) - Number(a.isDirectory) || a.path.localeCompare(b.path));
}

type Streamable = JSZip.JSZipObject & {
    internalStream(type: 'uint8array'): JSZip.JSZipStreamHelper<Uint8Array>;
};

// internalStream is public JSZip API that its type definitions leave out.
function isStreamable(file: JSZip.JSZipObject): file is Streamable {
    return 'internalStream' in file;
}

/** Decompresses one file, stopping as soon as it outgrows its declared size (zip bomb). */
export function extractEntry({ source, size }: ZipFileEntry, maxBytes = MAX_ENTRY_BYTES): Promise<Blob> {
    return new Promise((resolve, reject) => {
        if (size !== undefined && size > maxBytes) {
            reject(new Error('This file is too large to extract in the browser.'));
            return;
        }
        if (!isStreamable(source)) {
            reject(new Error('This file cannot be read.'));
            return;
        }
        const limit = size ?? maxBytes;
        const chunks: Uint8Array<ArrayBuffer>[] = [];
        let received = 0;
        const stream = source.internalStream('uint8array');
        stream
            .on('data', (chunk) => {
                received += chunk.length;
                if (received > limit) {
                    stream.pause();
                    chunks.length = 0;
                    reject(new Error('This file is larger than the archive declares, so extraction was stopped.'));
                    return;
                }
                chunks.push(new Uint8Array(chunk));
            })
            .on('error', () => reject(new Error('This file is corrupted or uses unsupported compression.')))
            // A generic binary type keeps the browser from ever rendering archive content.
            .on('end', () => resolve(new Blob(chunks, { type: 'application/octet-stream' })))
            .resume();
    });
}

export function archiveErrorMessage(error: unknown): string {
    const message = error instanceof Error ? error.message : '';
    if (/encrypted/i.test(message)) {
        return 'This archive is password-protected. Encrypted ZIP files are not supported.';
    }
    if (error instanceof RangeError || /memory|allocation|NotReadableError/i.test(message)) {
        return 'The browser ran out of memory while opening this archive.';
    }
    return 'This is not a valid ZIP archive, or it is corrupted.';
}

export function formatSize(bytes: number): string {
    if (bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
    const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${parseFloat((bytes / 1024 ** exponent).toFixed(1))} ${units[exponent]}`;
}
