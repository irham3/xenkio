import { useState, useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { ZipFileEntry, ZipExtractorState, ZipDownloadProgress } from '../types';
import {
    archiveErrorMessage,
    DISK_ENTRY_BYTES,
    downloadNames,
    extractEntry,
    extractEntryToDisk,
    readArchive,
} from '../lib/zip-utils';
import { canSaveToDisk } from '@/features/video-compressor/lib/save-picker';
import { useLeaveGuard } from '@/lib/leave-guard';

const EMPTY_STATE: ZipExtractorState = {
    files: [],
    zipName: '',
    isExtracting: false,
    error: null,
};

// Browsers drop downloads that are started back to back.
const DOWNLOAD_GAP_MS = 300;
// Revoking right after click() can cancel the download in some browsers.
const REVOKE_DELAY_MS = 30_000;

function saveBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}

export function useZipExtractor() {
    const [state, setState] = useState<ZipExtractorState>(EMPTY_STATE);
    const [progress, setProgress] = useState<ZipDownloadProgress | null>(null);
    // Bumped whenever the current archive is dropped, so stale async work stops.
    const sessionRef = useRef(0);
    const busyRef = useRef(false);
    useLeaveGuard(state.isExtracting, () => {
        sessionRef.current++;
    });

    useEffect(
        () => () => {
            sessionRef.current++;
        },
        [],
    );

    const startSession = useCallback(() => {
        busyRef.current = false;
        setProgress(null);
        return ++sessionRef.current;
    }, []);

    const extractZip = useCallback(
        async (file: File) => {
            const session = startSession();
            const fail = (error: string) => setState({ ...EMPTY_STATE, error });

            setState({ ...EMPTY_STATE, isExtracting: true, zipName: file.name });

            try {
                const files = await readArchive(file);
                if (session !== sessionRef.current) return;
                if (files.length === 0) fail('This archive is empty.');
                else setState({ ...EMPTY_STATE, files, zipName: file.name });
            } catch (error) {
                console.error('Zip extraction error:', error);
                if (session === sessionRef.current) fail(archiveErrorMessage(error));
            }
        },
        [startSession],
    );

    const reset = useCallback(() => {
        startSession();
        setState(EMPTY_STATE);
    }, [startSession]);

    const downloadFiles = useCallback(async (entries: ZipFileEntry[]) => {
        if (busyRef.current) return;
        busyRef.current = true;
        const session = sessionRef.current;
        const names = downloadNames(entries.map((entry) => entry.path));
        const failures: string[] = [];

        // The picker needs a fresh click, so only a single large file can be written to disk this way.
        const [single] = entries;
        let diskHandle: FileSystemFileHandle | null = null;
        if (entries.length === 1 && canSaveToDisk() && (single.size ?? 0) >= DISK_ENTRY_BYTES) {
            try {
                diskHandle = (await window.showSaveFilePicker?.({ suggestedName: names[0] })) ?? null;
            } catch {
                busyRef.current = false;
                return;
            }
        }

        const heavy = entries.filter((entry) => (entry.size ?? 0) >= DISK_ENTRY_BYTES);
        if (!diskHandle && heavy.length > 0) {
            const proceed = window.confirm(
                `${heavy.length === 1 ? 'This file is' : `${heavy.length} files are`} over 256 MB and this browser cannot write to disk, so ${heavy.length === 1 ? 'it' : 'each'} is held in memory while extracting. The tab may run out of memory. Continue?`,
            );
            if (!proceed) {
                busyRef.current = false;
                return;
            }
        }

        for (const [index, entry] of entries.entries()) {
            setProgress({ done: index, total: entries.length });
            try {
                if (diskHandle) {
                    await extractEntryToDisk(entry, diskHandle);
                    if (session !== sessionRef.current) return;
                } else {
                    const blob = await extractEntry(entry);
                    if (session !== sessionRef.current) return;
                    saveBlob(blob, names[index]);
                }
            } catch (error) {
                if (session !== sessionRef.current) return;
                const reason = error instanceof Error ? error.message : 'Extraction failed.';
                failures.push(`${names[index]}: ${reason}`);
            }
            if (index < entries.length - 1) {
                await new Promise((resolve) => setTimeout(resolve, DOWNLOAD_GAP_MS));
                if (session !== sessionRef.current) return;
            }
        }

        busyRef.current = false;
        setProgress(null);
        if (failures.length === 1) toast.error(failures[0]);
        else if (failures.length > 1) toast.error(`${failures.length} files could not be extracted.`);
    }, []);

    return {
        ...state,
        progress,
        extractZip,
        reset,
        downloadFiles,
    };
}
