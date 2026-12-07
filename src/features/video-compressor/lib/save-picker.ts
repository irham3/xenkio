// The File System Access API is not in TypeScript's DOM types yet.
interface SaveFilePickerOptions {
    suggestedName?: string;
    types?: { description?: string; accept: Record<string, string[]> }[];
}

declare global {
    interface Window {
        showSaveFilePicker?: (options?: SaveFilePickerOptions) => Promise<FileSystemFileHandle>;
        showDirectoryPicker?: (options?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
    }
}

/** True in browsers that can write a file straight to disk (Chrome, Edge and other Chromium browsers). */
export const canSaveToDisk = (): boolean =>
    typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';

/** Asks which folder big results go to. Must run straight from a click. Rejects with an AbortError if the user cancels. */
export function pickSaveFolder(): Promise<FileSystemDirectoryHandle> {
    if (!window.showDirectoryPicker) return Promise.reject(new Error('Saving to disk is not supported here.'));
    return window.showDirectoryPicker({ mode: 'readwrite' });
}

async function exists(folder: FileSystemDirectoryHandle, name: string): Promise<boolean> {
    try {
        await folder.getFileHandle(name);
        return true;
    } catch (cause) {
        if (cause instanceof DOMException && cause.name === 'NotFoundError') return false;
        throw cause;
    }
}

/** Creates a new file in the folder under a name that is neither used by an earlier result of this run nor already on disk, so nothing is ever overwritten. */
export async function createOutputFile(
    folder: FileSystemDirectoryHandle,
    name: string,
    taken: Set<string>,
): Promise<FileSystemFileHandle> {
    const dot = name.lastIndexOf('.');
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : '';
    let candidate = name;
    for (let n = 2; taken.has(candidate) || (await exists(folder, candidate)); n++) candidate = `${stem} (${n})${ext}`;
    taken.add(candidate);
    return folder.getFileHandle(candidate, { create: true });
}
