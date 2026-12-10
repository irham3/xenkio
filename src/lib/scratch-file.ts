const FOLDER = 'scratch';

export interface ScratchFile {
    writable: FileSystemWritableFileStream;
    /** The finished file. It stays on disk, so holding it does not take memory. */
    read: () => Promise<File>;
    discard: () => Promise<void>;
}

/** The file the last export of this tab wrote; its download link is gone once a new export starts. */
let previous: string | null = null;

const lockName = (file: string) => `${FOLDER}/${file}`;

/** Marks a file as in use until this tab closes, so other tabs leave it alone. */
function holdLock(file: string): Promise<void> {
    return new Promise((granted) => {
        void navigator.locks.request(lockName(file), () => {
            granted();
            return new Promise<never>(() => undefined);
        });
    });
}

/** Removes this tab's last file and whatever closed tabs left behind. */
async function removeUnused(folder: FileSystemDirectoryHandle): Promise<void> {
    const { held = [] } = await navigator.locks.query();
    const inUse = new Set(held.map((lock) => lock.name));
    const unused: string[] = [];
    for await (const name of folder.keys()) {
        if (name === previous || !inUse.has(lockName(name))) unused.push(name);
    }
    await Promise.all(unused.map((name) => folder.removeEntry(name).catch(() => undefined)));
}

/**
 * A new file in the browser's private storage, so a large output is written to disk while it is built.
 * Null where the browser cannot do that; the caller then builds in memory.
 */
export async function scratchFile(extension: string): Promise<ScratchFile | null> {
    try {
        const root = await navigator.storage.getDirectory();
        const folder = await root.getDirectoryHandle(FOLDER, { create: true });
        await removeUnused(folder);
        const name = `${crypto.randomUUID()}.${extension}`;
        await holdLock(name);
        const handle = await folder.getFileHandle(name, { create: true });
        const writable = await handle.createWritable();
        previous = name;
        return {
            writable,
            read: () => handle.getFile(),
            discard: async () => {
                await writable.abort().catch(() => undefined);
                await folder.removeEntry(name).catch(() => undefined);
            },
        };
    } catch {
        return null;
    }
}
