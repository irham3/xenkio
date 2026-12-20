import type { DownloadFile } from './catalog';

export interface FileRange {
    source: string;
    start: number;
    total: number;
}

// A single 272 MB Cache.put fails on some Chromium profiles even with free disk space.
// Each part has its own cache key so retrying only needs to fetch the missing ranges.
export function modelParts(source: string, total: number): DownloadFile[] {
    const size = 64 * 1024 * 1024;
    const files: DownloadFile[] = [];
    for (let start = 0; start < total; start += size) {
        const bytes = Math.min(size, total - start);
        const key = new URL(source);
        key.searchParams.set('xenkio-range', `${start}-${start + bytes - 1}`);
        files.push({ url: key.href, bytes, range: { source, start, total } });
    }
    return files;
}

const SPLIT_AT = 256 * 1024 * 1024;

export function modelDownloads(url: string, bytes: number): DownloadFile[] {
    return bytes >= SPLIT_AT ? modelParts(url, bytes) : [{ url, bytes }];
}

export async function readModel(
    url: string,
    expected: number,
    signal?: AbortSignal,
    progress?: (loaded: number) => void,
): Promise<Uint8Array> {
    const file = new Uint8Array(expected);
    const split = expected >= SPLIT_AT && typeof caches !== 'undefined';
    const parts = split ? modelParts(url, expected) : [{ url, bytes: expected }];
    let loaded = 0;
    for (const part of parts) {
        signal?.throwIfAborted();
        const response = split ? await caches.match(part.url, { ignoreVary: true }) : await fetch(url, { signal });
        if (!response?.ok || !response.body) throw new Error('Missing model data');
        const reader = response.body.getReader();
        const end = loaded + part.bytes;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            if (signal?.aborted || loaded + value.length > end) {
                await reader.cancel();
                throw new Error('Unexpected model data');
            }
            file.set(value, loaded);
            loaded += value.length;
            progress?.(loaded);
        }
        if (loaded !== end) throw new Error('Incomplete model data');
    }
    return file;
}
