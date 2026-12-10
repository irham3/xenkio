import { BlobSource, CustomSource, type Source } from 'mediabunny';
import type { DriveRemote } from '@/lib/drive-import';
import { createDriveReader } from './drive-reader';

/** A video to compress, wherever it lives. Sources are made on demand: each mediabunny Input owns and disposes one. */
export interface VideoInput {
    name: string;
    /** Bytes */
    size: number;
    open: () => Source;
}

const CACHE_BYTES = 64 * 1024 * 1024;

/** A file from the device. Read in slices from disk, so its size does not matter. */
export function localInput(file: File): VideoInput {
    return { name: file.name, size: file.size, open: () => new BlobSource(file) };
}

/** A public Drive file read in parts over the network; it is never held in memory whole. */
export function driveInput(remote: DriveRemote): VideoInput {
    return {
        name: remote.name,
        size: remote.size,
        open: () => {
            const controller = new AbortController();
            return new CustomSource({
                getSize: () => remote.size,
                read: createDriveReader(remote, controller.signal),
                dispose: () => controller.abort(),
                prefetchProfile: 'network',
                maxCacheSize: CACHE_BYTES,
            });
        },
    };
}

const driveRemotes = new WeakMap<File, DriveRemote>();

/** A list entry for a Drive file: it carries the name and size, and the bytes are read over the network later. */
export function driveStub(remote: DriveRemote): File {
    const stub = new File([], remote.name);
    Object.defineProperty(stub, 'size', { value: remote.size });
    driveRemotes.set(stub, remote);
    return stub;
}

export function isDriveStub(file: File): boolean {
    return driveRemotes.has(file);
}

/** Where a listed file's bytes come from: the device, or Drive for a stub. */
export function inputFor(file: File): VideoInput {
    const remote = driveRemotes.get(file);
    return remote ? driveInput(remote) : localInput(file);
}
