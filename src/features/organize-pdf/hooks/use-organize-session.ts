import { useCallback, useEffect, useRef, useState } from 'react';
import { useLeaveGuard } from '@/lib/leave-guard';
import { describeLoadError, downloadBlob, pdfBlob } from '@/features/merge-pdf/lib/pdf-utils';
import type { BoardPage, Rotation } from '../lib/board';
import { isBlank } from '../lib/blank';
import { buildPdf } from '../lib/export';
import { labelFiles, openPdf } from '../lib/open';
import { pagesWord } from '../lib/pages-word';
import { detectUpright } from '../lib/render';
import { OrganizeFile } from '../types';
import { useBoard } from './use-board';
import { keyOf, usePageRenderer } from './use-page-renderer';

const UNSAVED_COPY = {
    title: 'Pages not downloaded',
    description: 'Your new page order is not saved anywhere yet. If you leave now, it is lost.',
    leave: 'Leave anyway',
    stay: 'Stay',
};

/** The opened files and everything running on them: reading, saving, the blank page search and "Clear all". */
export function useOrganizeSession() {
    const [files, setFiles] = useState<OrganizeFile[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [pendingLoads, setPendingLoads] = useState(0);
    const [saving, setSaving] = useState(false);
    const [scan, setScan] = useState<number | null>(null);
    const [outputName, setOutputName] = useState('');
    // Board rotation that turns each source page upright, for pages whose text says so.
    const [upright, setUpright] = useState<ReadonlyMap<string, Rotation>>(() => new Map());
    const [lastSaved, setLastSaved] = useState<{ name: string; size: number; pages: BoardPage[] } | null>(null);
    const board = useBoard();
    const { pages, update, select, setStatus } = board;
    const { thumbnail, measureInk, reset } = usePageRenderer(files);
    const filesRef = useRef(files);
    const saveController = useRef<AbortController | null>(null);
    const scanController = useRef<AbortController | null>(null);
    const detectController = useRef(new AbortController());
    // Bumped by "Clear all" so files still being read are not added afterwards.
    const listVersion = useRef(0);

    const cancelSave = useCallback(() => saveController.current?.abort(), []);
    // Pages as opened lose nothing on leave; a changed board does until it is downloaded.
    const unsaved =
        pages !== lastSaved?.pages &&
        pages
            .map((page) => (page.kind === 'page' ? `${page.fileId}:${page.pageIndex}:${page.rotation}` : page.id))
            .join() !== files.flatMap((file) => file.pageSizes.map((_, index) => `${file.id}:${index}:0`)).join();
    useLeaveGuard(saving || unsaved, cancelSave, saving ? undefined : UNSAVED_COPY);

    useEffect(() => {
        filesRef.current = files;
    }, [files]);

    // pdf.js documents hold workers and memory; free them when the tool goes away.
    useEffect(() => {
        // Replaced here because development runs this cleanup once right after mounting.
        detectController.current = new AbortController();
        return () => {
            saveController.current?.abort();
            scanController.current?.abort();
            detectController.current.abort();
            filesRef.current.forEach((file) => void file.preview?.loadingTask.destroy());
        };
    }, []);

    /** Reads the text layer of new files in the background and notes pages that read sideways or upside down. */
    const findTurnedPages = useCallback(async (opened: OrganizeFile[]) => {
        const signal = detectController.current.signal;
        for (const file of opened) {
            const document = file.preview?.document;
            if (!document) continue;
            try {
                const found = await detectUpright(document, signal);
                const turned = [...found].filter(([, rotation]) => rotation !== 0);
                if (turned.length === 0) continue;
                setUpright((current) => {
                    const next = new Map(current);
                    turned.forEach(([pageIndex, rotation]) => next.set(keyOf(file.id, pageIndex), rotation));
                    return next;
                });
            } catch (cause) {
                if (signal.aborted) return;
                // The check is a convenience; the pages still work without it.
                console.warn(`Could not read the text of ${file.name}:`, cause);
            }
        }
    }, []);

    const onDrop = useCallback(
        async (accepted: File[], rejections: readonly { file: File }[]) => {
            const failures = rejections.map(({ file }) => `${file.name} (not a PDF)`);
            const version = listVersion.current;
            setError(null);
            setPendingLoads((count) => count + 1);

            const read: Awaited<ReturnType<typeof openPdf>>[] = [];
            for (const file of accepted) {
                try {
                    read.push(await openPdf(file));
                } catch (cause) {
                    failures.push(`${file.name} (${describeLoadError(cause)})`);
                }
                await new Promise((resolve) => setTimeout(resolve));
            }

            setPendingLoads((count) => count - 1);
            if (version !== listVersion.current) {
                read.forEach((file) => void file.preview?.loadingTask.destroy());
                return;
            }
            if (failures.length > 0) setError(`Could not open: ${failures.join(', ')}`);
            if (read.length === 0) return;

            const opened = labelFiles(filesRef.current.length, read);
            filesRef.current = [...filesRef.current, ...opened];
            setFiles(filesRef.current);
            setOutputName((name) => name || `${opened[0].name.replace(/\.pdf$/i, '')}-organized`);
            const added: BoardPage[] = opened.flatMap((file) =>
                file.pageSizes.map((_, pageIndex) => ({
                    id: crypto.randomUUID(),
                    kind: 'page' as const,
                    fileId: file.id,
                    pageIndex,
                    rotation: 0 as const,
                })),
            );
            const from = opened.length === 1 ? opened[0].name : `${opened.length} files`;
            update((current) => [...current, ...added], `Added ${pagesWord(added.length)} from ${from}`);
            void findTurnedPages(opened);
        },
        [update, findTurnedPages],
    );

    const clearAll = () => {
        // Clearing cannot be undone, so ask first when there is work to lose.
        if (unsaved && !window.confirm('Clear all files? Your new page order is lost.')) return;
        listVersion.current += 1;
        scanController.current?.abort();
        detectController.current.abort();
        detectController.current = new AbortController();
        setUpright(new Map());
        setLastSaved(null);
        files.forEach((file) => void file.preview?.loadingTask.destroy());
        reset();
        filesRef.current = [];
        setFiles([]);
        setOutputName('');
        setError(null);
        board.replace([]);
        setStatus('Cleared');
    };

    const findBlank = async () => {
        scanController.current?.abort();
        const controller = new AbortController();
        scanController.current = controller;
        setScan(0);
        try {
            const sources = [
                ...new Map(
                    pages.flatMap((page) =>
                        page.kind === 'page' ? [[keyOf(page.fileId, page.pageIndex), page] as const] : [],
                    ),
                ).values(),
            ];
            const coverage = await measureInk(sources, controller.signal, setScan);
            const ids = pages
                .filter((page) => {
                    if (page.kind === 'blank') return true;
                    const value = coverage.get(keyOf(page.fileId, page.pageIndex));
                    return value !== undefined && isBlank(value);
                })
                .map((page) => page.id);
            select(
                ids,
                ids.length === 0
                    ? 'No blank pages found'
                    : `Selected ${ids.length} blank ${ids.length === 1 ? 'page' : 'pages'}`,
            );
            board.setAnchor(null);
        } catch (cause) {
            if (controller.signal.aborted) setStatus('Blank page search stopped');
            else setError('Could not check the pages for blanks. Try again, or select them by hand.');
            if (!controller.signal.aborted) console.error('Blank page search failed:', cause);
        } finally {
            if (scanController.current === controller) {
                scanController.current = null;
                setScan(null);
            }
        }
    };

    const save = async (subset: BoardPage[], suffix: string) => {
        saveController.current?.abort();
        const controller = new AbortController();
        saveController.current = controller;
        setSaving(true);
        setError(null);
        try {
            const bytes = await buildPdf(subset, files, controller.signal);
            const base = outputName.trim().replace(/\.pdf$/i, '') || 'organized';
            const name = `${base}${suffix}.pdf`;
            downloadBlob(pdfBlob(bytes), name);
            setLastSaved({ name, size: bytes.length, pages: subset });
            setStatus(`Saved ${pagesWord(subset.length)} as ${name}`);
        } catch (cause) {
            if (controller.signal.aborted) {
                setStatus('Saving stopped');
            } else {
                console.error('Saving the PDF failed:', cause);
                setError(cause instanceof Error ? cause.message : 'Could not save the PDF. Try again.');
            }
        } finally {
            if (saveController.current === controller) saveController.current = null;
            setSaving(false);
        }
    };

    const stopBlankSearch = () => scanController.current?.abort();

    return {
        board,
        thumbnail,
        files,
        error,
        pendingLoads,
        saving,
        scan,
        outputName,
        setOutputName,
        upright,
        lastSaved,
        cancelSave,
        onDrop,
        clearAll,
        findBlank,
        stopBlankSearch,
        save,
    };
}
