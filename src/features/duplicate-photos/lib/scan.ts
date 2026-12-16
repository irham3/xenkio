import type { Photo } from './group';
import type { Fingerprint } from './hash';

export interface Entry {
    file: File;
    path: string;
    /** Present when the folder was opened through the directory picker, which is what allows deleting. */
    folder?: FileSystemDirectoryHandle;
}

export const isPhoto = (name: string) => /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(name);

interface Reply {
    id: number;
    width?: number;
    height?: number;
    print?: Fingerprint;
}

/** Fingerprints every entry in a few workers. `id` of a photo is its place in `entries`. */
export function scan(entries: Entry[], onProgress: (done: number) => void) {
    const count = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1), entries.length);
    const workers = Array.from(
        { length: count },
        () => new Worker(new URL('./hash.worker.ts', import.meta.url), { type: 'module' }),
    );
    const stop = () => workers.forEach((worker) => worker.terminate());
    const photos: Photo[] = [];
    const failed: string[] = [];
    let next = 0;
    let done = 0;

    const result = new Promise<{ photos: Photo[]; failed: string[] }>((resolve, reject) => {
        if (!entries.length) return resolve({ photos, failed });
        for (const worker of workers) {
            const feed = () => {
                if (next < entries.length) worker.postMessage({ id: next, file: entries[next++].file });
            };
            worker.onmessage = ({ data: { id, width, height, print } }: MessageEvent<Reply>) => {
                const { file, path } = entries[id];
                if (print && width && height)
                    photos.push({ id, name: file.name, path, bytes: file.size, width, height, print });
                else failed.push(path);
                onProgress(++done);
                if (done === entries.length) {
                    stop();
                    resolve({ photos, failed });
                } else feed();
            };
            worker.onerror = () => {
                stop();
                reject(new Error('Reading the photos stopped. Try a smaller folder.'));
            };
            feed();
        }
    });

    return { result, cancel: stop };
}

type Picker = (options: { mode: 'read' }) => Promise<FileSystemDirectoryHandle>;
type Iterable = FileSystemDirectoryHandle & { values(): AsyncIterable<FileSystemHandle> };

export const picker = (): Picker | undefined => (window as { showDirectoryPicker?: Picker }).showDirectoryPicker;

/** Every photo below the folder, each remembering the folder that holds it. */
export async function readFolder(folder: FileSystemDirectoryHandle, path = folder.name): Promise<Entry[]> {
    const found: Entry[] = [];
    for await (const handle of (folder as Iterable).values()) {
        if (handle.kind === 'directory') {
            found.push(...(await readFolder(handle as FileSystemDirectoryHandle, `${path}/${handle.name}`)));
        } else if (isPhoto(handle.name)) {
            const file = await (handle as FileSystemFileHandle).getFile();
            found.push({ file, path: `${path}/${handle.name}`, folder });
        }
    }
    return found;
}

/** Deletes the files from disk after the browser's own permission prompt. Returns the ids that are gone. */
export async function deleteFiles(root: FileSystemDirectoryHandle, entries: Entry[], ids: number[]) {
    const handle = root as FileSystemDirectoryHandle & {
        requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
    };
    if ((await handle.requestPermission({ mode: 'readwrite' })) !== 'granted') {
        throw new Error('Nothing was deleted: the browser was not allowed to change the folder.');
    }
    const gone: number[] = [];
    for (const id of ids) {
        const { folder, file } = entries[id];
        try {
            // A file changed since the scan is not the one that was looked at
            const current = await (await folder?.getFileHandle(file.name))?.getFile();
            if (current?.size !== file.size || current.lastModified !== file.lastModified) continue;
            await folder?.removeEntry(file.name);
            gone.push(id);
        } catch {
            // Left in place; the caller reports how many were deleted
        }
    }
    return gone;
}
