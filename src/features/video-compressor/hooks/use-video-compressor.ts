import { useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { useBatch, type BatchJob } from '@/hooks/use-batch';
import { createFileMemo } from '@/lib/remember-by-file';
import type { CompressionResult, CompressionSettings } from '../types';
import { compressVideo, mayNeedDisk } from '../lib/compress';
import { inputFor } from '../lib/inputs';
import { canSaveToDisk, pickSaveFolder } from '../lib/save-picker';

/** A queue of videos compressed one after another with the settings in force when each one starts. */
export function useVideoCompressor(settings: CompressionSettings) {
    const folderRef = useRef<FileSystemDirectoryHandle | null>(null);
    const takenRef = useRef(new Set<string>());
    const memoRef = useRef(createFileMemo<CompressionResult>());

    const compress = useCallback(
        (file: File, job: BatchJob) => {
            const folder = folderRef.current;
            const disk = folder ? { folder, taken: takenRef.current } : null;
            return memoRef.current.run(file, JSON.stringify(settings), () =>
                compressVideo(inputFor(file), settings, job, disk),
            );
        },
        [settings],
    );
    const batch = useBatch<CompressionResult>(compress, { concurrency: 1, autoStart: false });
    const { items, start } = batch;

    /** Asks for a folder when a result may be too big for memory, then runs the queue. */
    const begin = useCallback(async () => {
        folderRef.current = null;
        if (items.every((item) => item.status !== 'done')) takenRef.current.clear();
        const sizes = items.filter((item) => item.status !== 'done').map((item) => item.file.size);
        if (canSaveToDisk() && mayNeedDisk(sizes, settings)) {
            try {
                // The dialog needs the click that called this, so nothing is awaited before it
                folderRef.current = await pickSaveFolder();
            } catch (err) {
                if (!(err instanceof DOMException && err.name === 'AbortError')) {
                    toast.error('Could not open the folder dialog.');
                }
                return;
            }
        }
        start();
    }, [items, settings, start]);

    return { ...batch, begin };
}
