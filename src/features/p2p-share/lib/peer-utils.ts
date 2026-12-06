import { createSHA256 } from 'hash-wasm';
import type { PeerMessage } from '../types';

/** Received files at least this large are saved straight to disk where the browser allows it. */
export const DISK_RECEIVE_BYTES = 64 * 1024 * 1024;
/** Above this much received data held in memory, the user is warned. */
export const MEMORY_WARNING_BYTES = 512 * 1024 * 1024;
const HASH_SLICE_BYTES = 8 * 1024 * 1024;
/** Keeps a JSON text message under the data channel message size limit. */
export const MAX_TEXT_LENGTH = 10_000;
/** Largest message size that every browser pairing delivers reliably. */
export const CHUNK_BYTES = 16 * 1024;

export const CUSTOM_PEER_ID_REGEX = /^(?=.{4,20}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** The ID format PeerJS accepts */
export const PEER_ID_REGEX = /^[A-Za-z0-9]+(?:[ _-][A-Za-z0-9]+)*$/;

// 32 characters, so a random byte maps onto them without bias
const ID_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

export function generatePeerId(): string {
    const chars = Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => ID_ALPHABET[byte % 32]).join('');
    return `xk-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8)}`;
}

/** Makes a name from the other device safe to display and to save. */
export function sanitizeFileName(name: string): string {
    const cleaned = name
        // control and invisible formatting characters, including right-to-left overrides
        .replace(/[\p{Cc}\p{Cf}]/gu, '')
        .replace(/[\\/:*?"<>|]/g, '_')
        .replace(/^[.\s]+/, '')
        .trim();
    if (cleaned.length <= 150) return cleaned || 'download';
    const extension = /\.[^.]{1,16}$/.exec(cleaned)?.[0] ?? '';
    return cleaned.slice(0, 150 - extension.length) + extension;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

/** Validates a control message from the other device. Returns null for anything unexpected. */
export function parseMessage(raw: string): PeerMessage | null {
    let data: unknown;
    try {
        data = JSON.parse(raw);
    } catch {
        return null;
    }
    if (!isRecord(data)) return null;
    const { t, id } = data;

    if (t === 'welcome' || t === 'decline' || t === 'busy') return { t };
    if (t === 'text') {
        const { text } = data;
        return typeof text === 'string' && text.length <= MAX_TEXT_LENGTH ? { t, text } : null;
    }

    if (typeof id !== 'string' || !id || id.length > 64) return null;
    if (t === 'accept' || t === 'cancel') return { t, id };
    if (t === 'result') return typeof data.ok === 'boolean' ? { t, id, ok: data.ok } : null;
    if (t === 'offer') {
        const { name, size, sha256 } = data;
        const valid =
            typeof name === 'string' &&
            typeof size === 'number' &&
            Number.isSafeInteger(size) &&
            size >= 0 &&
            typeof sha256 === 'string' &&
            /^[0-9a-f]{64}$/.test(sha256);
        return valid ? { t, id, name: sanitizeFileName(name), size, sha256 } : null;
    }
    return null;
}

/** Hashes slice by slice, so a file of any size is never read into memory whole. */
export async function sha256Hex(blob: Blob): Promise<string> {
    const hasher = await createSHA256();
    hasher.init();
    for (let offset = 0; offset < blob.size; offset += HASH_SLICE_BYTES) {
        hasher.update(new Uint8Array(await blob.slice(offset, offset + HASH_SLICE_BYTES).arrayBuffer()));
    }
    return hasher.digest('hex');
}

export function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
    return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

export function downloadBlob(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // Revoking in the same tick can cancel the download in some browsers.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
