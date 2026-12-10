/**
 * Where results go. With the File System Access API they are written straight to disk;
 * elsewhere they are built as Blobs and downloaded.
 */
import { numbered } from './names';

interface PickerWindow {
    showSaveFilePicker?: (options: { suggestedName: string }) => Promise<FileSystemFileHandle>;
    showDirectoryPicker?: (options: { mode: 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
}

export interface Destination {
    /** One handle per output, or none when results come back as Blobs. */
    handles: (FileSystemFileHandle | undefined)[];
    names: string[];
    /** Removes the empty placeholder of an output that was not written. */
    discard: (index: number) => Promise<void>;
}

const pickers = () => window as unknown as PickerWindow;

export const canSaveToDisk = (outputs: number) =>
    typeof window !== 'undefined' &&
    Boolean(outputs > 1 ? pickers().showDirectoryPicker : pickers().showSaveFilePicker);

async function freeName(folder: FileSystemDirectoryHandle, name: string): Promise<string> {
    for (let n = 1; ; n++) {
        const candidate = n === 1 ? name : numbered(name, n);
        try {
            await folder.getFileHandle(candidate);
        } catch (error) {
            // A folder with that name also counts as taken.
            if (error instanceof DOMException && error.name === 'NotFoundError') return candidate;
            if (!(error instanceof DOMException && error.name === 'TypeMismatchError')) throw error;
        }
    }
}

const isEmpty = async (handle: FileSystemFileHandle) => (await handle.getFile()).size === 0;

/**
 * Asks where to save; must be called straight from a click. Returns null when the person closes
 * the dialog. Existing files in a chosen folder are never overwritten.
 */
export async function chooseDestination(names: string[]): Promise<Destination | null> {
    const inMemory: Destination = { handles: [], names, discard: async () => {} };
    if (!canSaveToDisk(names.length)) return inMemory;
    try {
        if (names.length === 1) {
            const handle = await pickers().showSaveFilePicker!({ suggestedName: names[0] });
            return {
                handles: [handle],
                names: [handle.name],
                discard: async () => {
                    const removable = handle as FileSystemFileHandle & { remove?: () => Promise<void> };
                    if (await isEmpty(handle)) await removable.remove?.();
                },
            };
        }
        const folder = await pickers().showDirectoryPicker!({ mode: 'readwrite' });
        const handles: FileSystemFileHandle[] = [];
        const saved: string[] = [];
        for (const name of names) {
            const free = await freeName(folder, name);
            handles.push(await folder.getFileHandle(free, { create: true }));
            saved.push(free);
        }
        return {
            handles,
            names: saved,
            discard: async (index) => {
                if (await isEmpty(handles[index])) await folder.removeEntry(saved[index]);
            },
        };
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return null;
        // Blocked pickers (embedded frames, strict settings) fall back to a normal download.
        return inMemory;
    }
}
