// The File System Access API is not in TypeScript's DOM types yet.
interface SaveFilePickerOptions {
    suggestedName?: string;
    types?: { description?: string; accept: Record<string, string[]> }[];
}

declare global {
    interface Window {
        showSaveFilePicker?: (options?: SaveFilePickerOptions) => Promise<FileSystemFileHandle>;
    }
}

/** True in browsers that can write a file straight to disk (Chrome, Edge and other Chromium browsers). */
export const canSaveToDisk = (): boolean =>
    typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';

/** Asks where to save the MP4. Must run straight from a click. Rejects with an AbortError if the user cancels. */
export function pickMp4Destination(suggestedName: string): Promise<FileSystemFileHandle> {
    if (!window.showSaveFilePicker) return Promise.reject(new Error('Saving to disk is not supported here.'));
    return window.showSaveFilePicker({
        suggestedName,
        types: [{ description: 'MP4 video', accept: { 'video/mp4': ['.mp4'] } }],
    });
}
