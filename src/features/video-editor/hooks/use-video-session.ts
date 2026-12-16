'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { MissingDownloadError } from '@/lib/downloads';
import { useLeaveGuard } from '@/lib/leave-guard';
import { useWakeLock } from '@/features/video-compressor/hooks/use-wake-lock';
import { friendly } from '../lib/messages';
import { exportVideo, filmstrip, probe } from '../lib/media';
import { initialEdit } from '../lib/plan';
import type { Edit, ExportState, SourceInfo } from '../types';
import type { useHistory } from './use-history';

/** The opened video and its export: one hook because opening another file aborts and resets the export. */
export function useVideoSession(history: ReturnType<typeof useHistory<Edit>>) {
    const edit = history.value;
    const [file, setFile] = useState<File | null>(null);
    const [info, setInfo] = useState<SourceInfo | null>(null);
    const [src, setSrc] = useState<string | null>(null);
    const [opening, setOpening] = useState(false);
    const [openError, setOpenError] = useState<string | null>(null);
    const [thumbnails, setThumbnails] = useState<string[]>([]);
    const [current, setCurrent] = useState(0);
    const [exportState, setExportState] = useState<ExportState>({ status: 'idle' });
    const abortRef = useRef<AbortController | null>(null);

    const exporting = exportState.status === 'running';
    useLeaveGuard(exporting, () => abortRef.current?.abort());
    useWakeLock(exporting);

    const openCount = useRef(0);
    const open = useCallback(async (next: File) => {
        const request = ++openCount.current;
        abortRef.current?.abort();
        setOpening(true);
        setOpenError(null);
        try {
            const probed = await probe(next);
            // A later pick wins over one that is still being read
            if (request !== openCount.current) return;
            // Only now: a file that fails to open leaves the old video and its filmstrip
            setThumbnails([]);
            setFile(next);
            setInfo(probed);
            setSrc((old) => {
                if (old) URL.revokeObjectURL(old);
                return URL.createObjectURL(next);
            });
            history.reset(initialEdit(probed));
            setCurrent(0);
            setExportState({ status: 'idle' });
        } catch (err) {
            if (request !== openCount.current) return;
            console.error(err);
            setOpenError(
                friendly(
                    err instanceof Error ? err.message : '',
                    'This video could not be opened. Try an MP4, MOV, WebM or MKV file, or convert it to MP4 first.',
                ),
            );
        } finally {
            if (request === openCount.current) setOpening(false);
        }
        // history.reset is stable
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Filmstrip for the timeline, drawn in the background after the video opens
    useEffect(() => {
        if (!file) return;
        const controller = new AbortController();
        filmstrip(file, 12, 64, controller.signal)
            .then((urls) => {
                if (!controller.signal.aborted) setThumbnails(urls);
            })
            .catch(() => undefined);
        return () => controller.abort();
    }, [file]);

    useEffect(
        () => () => {
            if (src) URL.revokeObjectURL(src);
        },
        [src],
    );

    // A finished export goes stale as soon as the edit changes
    const resultUrl = exportState.status === 'done' ? exportState.url : null;
    useEffect(() => {
        if (!resultUrl) return;
        return () => URL.revokeObjectURL(resultUrl);
    }, [resultUrl]);
    const editKey = JSON.stringify(edit);
    const exportedKey = useRef<string | null>(null);
    useEffect(() => {
        if (exportedKey.current !== null && exportedKey.current !== editKey) {
            exportedKey.current = null;
            setExportState((state) =>
                state.status === 'done' || state.status === 'error' ? { status: 'idle' } : state,
            );
        }
    }, [editKey]);

    const runExport = async () => {
        if (!file || !info) return;
        const controller = new AbortController();
        abortRef.current = controller;
        setExportState({ status: 'running', progress: 0 });
        try {
            const result = await exportVideo(file, info, edit, {
                signal: controller.signal,
                onProgress: (ratio) => setExportState({ status: 'running', progress: ratio }),
            });
            exportedKey.current = editKey;
            setExportState({ status: 'done', result, url: URL.createObjectURL(result.blob) });
        } catch (err) {
            if (controller.signal.aborted) {
                setExportState({ status: 'idle' });
                toast('Export cancelled');
                return;
            }
            console.error(err);
            exportedKey.current = editKey;
            const message =
                err instanceof Error && err.message
                    ? err.message
                    : 'The export failed. Try MP4, a smaller size, or another browser.';
            setExportState({
                status: 'error',
                message: friendly(message),
                needsEngine: err instanceof MissingDownloadError,
            });
        } finally {
            if (abortRef.current === controller) abortRef.current = null;
        }
    };

    return {
        file,
        info,
        src,
        opening,
        openError,
        thumbnails,
        current,
        setCurrent,
        exportState,
        setExportState,
        exporting,
        abortRef,
        open,
        runExport,
    };
}
