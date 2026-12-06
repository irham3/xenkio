import { describe, expect, it, vi } from 'vitest';
import type { DriveRemote } from '@/lib/drive-import';
import { createDriveReader } from './drive-reader';

const MIB = 1024 * 1024;
const remote: DriveRemote = { link: { id: 'x'.repeat(12) }, name: 'v.mp4', size: 30 * MIB, mimeType: 'video/mp4' };

// Byte i of the fake file is i % 251, so any slice can be checked.
const fakeRange = () =>
    vi.fn(async (_remote: DriveRemote, start: number, end: number) => {
        const bytes = Uint8Array.from({ length: end - start }, (_, i) => (start + i) % 251);
        return new Response(bytes).body as ReadableStream<Uint8Array>;
    });

describe('createDriveReader', () => {
    it('serves many small reads from one block request', async () => {
        const range = fakeRange();
        const read = createDriveReader(remote, undefined, range);

        for (const start of [0, 100, 5000, 2 * MIB]) await read(start, start + 64);

        expect(range).toHaveBeenCalledTimes(1);
        expect(range).toHaveBeenCalledWith(remote, 0, 8 * MIB, undefined);
    });

    it('returns the right bytes across a block boundary', async () => {
        const read = createDriveReader(remote, undefined, fakeRange());
        const start = 8 * MIB - 10;

        const data = (await read(start, start + 20)) as Uint8Array;

        expect(Array.from(data)).toEqual(Array.from({ length: 20 }, (_, i) => (start + i) % 251));
    });

    it('streams a large read in a single request', async () => {
        const range = fakeRange();
        const read = createDriveReader(remote, undefined, range);

        const result = await read(0, 20 * MIB);

        expect(result).toBeInstanceOf(ReadableStream);
        expect(range).toHaveBeenCalledTimes(1);
    });
});
