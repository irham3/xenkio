import { useCallback } from 'react';
import {
    useDropzone as useBaseDropzone,
    type DropEvent,
    type DropzoneOptions,
    type DropzoneState,
} from 'react-dropzone';
import { fromEvent } from 'file-selector';
import { toast } from 'sonner';

export type { Accept, DropzoneInputProps, DropzoneRootProps, FileRejection } from 'react-dropzone';

const IGNORED_NAMES = new Set(['.DS_Store', 'Thumbs.db']);

/**
 * The files of a drop, read while the drop event is still running. Chromium empties a DataTransfer once
 * the handler awaits, and the library's own reader also asks every item for a file system handle, a call
 * that has crashed or never answered in some Chrome builds. The drop then lost its files with no sign.
 */
function droppedFiles(transfer: DataTransfer): File[] {
    const files = Array.from(transfer.files);
    if (files.length > 0) return files;
    return Array.from(transfer.items)
        .filter((item) => item.kind === 'file')
        .map((item) => item.getAsFile())
        .filter((file) => file !== null);
}

async function filesFromEvent(event: DropEvent | FileSystemFileHandle[]): Promise<Array<File | DataTransferItem>> {
    if (!Array.isArray(event) && 'dataTransfer' in event && event.dataTransfer) {
        const transfer = event.dataTransfer;
        // While dragging, only the items are readable; they tell the zone whether the type is accepted.
        if (event.type !== 'drop') return Array.from(transfer.items).filter((item) => item.kind === 'file');
        const files = droppedFiles(transfer);
        // Handed over as a picked file list, so names and inferred types match a file chosen by click.
        const typed = await fromEvent({ target: { files } });
        return typed.filter((file) => !(file instanceof File) || !IGNORED_NAMES.has(file.name));
    }
    return fromEvent(event);
}

function reportReadError(error: Error) {
    console.error(error);
    toast.error('These files could not be read. Try again, or choose them with the file picker.');
}

/**
 * react-dropzone's hook with a drop reader that never loses files and an error that shows up on screen.
 * Every tool takes files through this one, so a fix here reaches all of them.
 */
export function useDropzone(options: DropzoneOptions = {}): DropzoneState {
    const { onError } = options;
    const handleError = useCallback(
        (error: Error) => {
            if (onError) onError(error);
            else reportReadError(error);
        },
        [onError],
    );
    return useBaseDropzone({ getFilesFromEvent: filesFromEvent, ...options, onError: handleError });
}
