import { type DriveRemote, readDriveRange } from '@/lib/drive-import';

const BLOCK_BYTES = 8 * 1024 * 1024;
const CACHED_BLOCKS = 4;
const MAX_IN_FLIGHT = 2;

type RangeReader = (
    remote: DriveRemote,
    start: number,
    end: number,
    signal?: AbortSignal,
) => Promise<ReadableStream<Uint8Array>>;

/**
 * Reads a Drive file for a media decoder. Decoders ask for many small ranges (headers, index, one frame group at a
 * time); sending each to Google as its own request looks like automated traffic and gets the network blocked for a
 * while. Small reads are therefore served from aligned 8 MiB blocks that are fetched once, kept for a moment and
 * shared, with at most two requests in flight. Large reads stream straight through in one request.
 */
export function createDriveReader(remote: DriveRemote, signal?: AbortSignal, readRange: RangeReader = readDriveRange) {
    const blocks = new Map<number, Promise<Uint8Array>>();
    let inFlight = 0;
    const waiting: (() => void)[] = [];

    async function slot<T>(work: () => Promise<T>): Promise<T> {
        while (inFlight >= MAX_IN_FLIGHT) await new Promise<void>((resolve) => waiting.push(resolve));
        inFlight++;
        try {
            return await work();
        } finally {
            inFlight--;
            waiting.shift()?.();
        }
    }

    function block(index: number): Promise<Uint8Array> {
        const cached = blocks.get(index);
        if (cached) {
            blocks.delete(index);
            blocks.set(index, cached);
            return cached;
        }
        const start = index * BLOCK_BYTES;
        const end = Math.min(remote.size, start + BLOCK_BYTES);
        const loading = slot(
            async () => new Uint8Array(await new Response(await readRange(remote, start, end, signal)).arrayBuffer()),
        );
        blocks.set(index, loading);
        loading.catch(() => blocks.delete(index));
        while (blocks.size > CACHED_BLOCKS) blocks.delete(blocks.keys().next().value as number);
        return loading;
    }

    return async function read(start: number, end: number): Promise<Uint8Array | ReadableStream<Uint8Array>> {
        if (end - start > BLOCK_BYTES) return readRange(remote, start, end, signal);

        const first = Math.floor(start / BLOCK_BYTES);
        const last = Math.floor((end - 1) / BLOCK_BYTES);
        const parts = await Promise.all(Array.from({ length: last - first + 1 }, (_, i) => block(first + i)));
        const out = new Uint8Array(end - start);
        let written = 0;
        for (const [i, data] of parts.entries()) {
            const blockStart = (first + i) * BLOCK_BYTES;
            const from = Math.max(start, blockStart) - blockStart;
            const to = Math.min(end, blockStart + data.length) - blockStart;
            out.set(data.subarray(from, to), written);
            written += to - from;
        }
        return out;
    };
}
