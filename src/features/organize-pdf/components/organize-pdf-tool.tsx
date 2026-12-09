'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useDropzone } from 'react-dropzone';
import { ArrowClockwise, ArrowsDownUp, DownloadSimple, Plus, Trash } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
import { StepHeading } from '@/components/tools/step-heading';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { describeLoadError, downloadBlob, formatSize, pdfBlob } from '@/features/merge-pdf/lib/pdf-utils';
import { PdfUploader } from '@/features/merge-pdf/components/pdf-uploader';
import {
    BoardPage,
    Rotation,
    deletePages,
    duplicatePages,
    insertBlank,
    movePages,
    pagesAtParity,
    reversePages,
    rotatePages,
} from '../lib/board';
import { isBlank } from '../lib/blank';
import { buildPdf } from '../lib/export';
import { fileLabel, openPdf } from '../lib/open';
import { detectUpright } from '../lib/render';
import { useBoard } from '../hooks/use-board';
import { usePageDrop } from '../hooks/use-page-drop';
import { keyOf, usePageRenderer } from '../hooks/use-page-renderer';
import { OrganizeFile } from '../types';
import { BoardToolbar } from './board-toolbar';
import { PageBoard } from './page-board';
import { visibleSize } from './page-card';

const A4 = { width: 595.28, height: 841.89 };

const pagesWord = (count: number) => `${count} page${count === 1 ? '' : 's'}`;

const UNSAVED_COPY = {
    title: 'Pages not downloaded',
    description: 'Your new page order is not saved anywhere yet. If you leave now, it is lost.',
    leave: 'Leave anyway',
    stay: 'Stay',
};

const isPdf = (file: File) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

const isEditable = (target: EventTarget | null) =>
    target instanceof HTMLElement && target.matches('input, textarea, select, [contenteditable="true"]');

export function OrganizePdfTool() {
    const [files, setFiles] = useState<OrganizeFile[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [pendingLoads, setPendingLoads] = useState(0);
    const [saving, setSaving] = useState(false);
    const [scan, setScan] = useState<number | null>(null);
    const [outputName, setOutputName] = useState('');
    const [dragged, setDragged] = useState(false);
    // Board rotation that turns each source page upright, for pages whose text says so.
    const [upright, setUpright] = useState<ReadonlyMap<string, Rotation>>(() => new Map());
    const [lastSaved, setLastSaved] = useState<{ name: string; size: number; pages: BoardPage[] } | null>(null);
    const board = useBoard();
    const { pages, selected, change, update, select, setStatus, undo, redo } = board;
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

    const fileById = useMemo(() => new Map(files.map((file) => [file.id, file])), [files]);
    const selectedPages = useMemo(() => pages.filter((page) => selected.has(page.id)), [pages, selected]);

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

            const opened: OrganizeFile[] = [];
            for (const file of accepted) {
                try {
                    opened.push(await openPdf(file, fileLabel(filesRef.current.length + opened.length)));
                } catch (cause) {
                    failures.push(`${file.name} (${describeLoadError(cause)})`);
                }
                await new Promise((resolve) => setTimeout(resolve));
            }

            setPendingLoads((count) => count - 1);
            if (version !== listVersion.current) {
                opened.forEach((file) => void file.preview?.loadingTask.destroy());
                return;
            }
            if (failures.length > 0) setError(`Could not open: ${failures.join(', ')}`);
            if (opened.length === 0) return;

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

    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        accept: { 'application/pdf': ['.pdf'] },
        noClick: files.length > 0,
        noKeyboard: files.length > 0,
        // usePageDrop handles drops outside the uploader; react-dropzone would swallow them.
        preventDropOnDocument: false,
    });

    const droppingOnPage = usePageDrop(
        (dropped) =>
            void onDrop(
                dropped.filter(isPdf),
                dropped.filter((file) => !isPdf(file)).map((file) => ({ file })),
            ),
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

    // Every board change below is one undo step.
    const rotate = (ids: ReadonlySet<string>, delta: number) =>
        change(rotatePages(pages, ids, delta), `Rotated ${pagesWord(ids.size)} ${delta < 0 ? 'left' : 'right'}`);

    const remove = (ids: ReadonlySet<string>) => {
        const first = pages.findIndex((page) => ids.has(page.id));
        const next = deletePages(pages, ids);
        change(
            next,
            `Deleted ${pagesWord(ids.size)}`,
            [...selected].filter((id) => !ids.has(id)),
        );
        const neighbour = next[Math.min(first, next.length - 1)];
        if (neighbour) board.setFocusId(neighbour.id);
    };

    const move = (ids: ReadonlySet<string>, target: number) => {
        const next = movePages(pages, ids, target);
        const position = next.findIndex((page) => ids.has(page.id)) + 1;
        change(next, `Moved ${pagesWord(ids.size)} to position ${position}`);
    };

    const duplicate = () => {
        const { pages: next, copies } = duplicatePages(pages, selected, () => crypto.randomUUID());
        change(next, `Duplicated ${pagesWord(copies.length)}`);
    };

    const addBlank = () => {
        const last = pages.reduce((at, page, i) => (selected.has(page.id) ? i : at), -1);
        const index = last >= 0 ? last + 1 : pages.length;
        const neighbour = pages[index - 1] ?? pages[index];
        const size =
            (neighbour &&
                visibleSize(neighbour, neighbour.kind === 'page' ? fileById.get(neighbour.fileId) : undefined)) ??
            A4;
        const sideways = neighbour ? neighbour.rotation % 180 !== 0 : false;
        const { pages: next, id } = insertBlank(
            pages,
            index,
            sideways ? { width: size.height, height: size.width } : size,
            () => crypto.randomUUID(),
        );
        change(next, `Inserted a blank page at position ${index + 1}`, [id]);
        board.setAnchor(id);
        board.setFocusId(id);
    };

    const reverse = () => {
        const subset = selected.size > 1;
        change(
            reversePages(pages, selected),
            subset ? `Reversed the order of ${pagesWord(selected.size)}` : 'Reversed all pages',
        );
    };

    const turned = pages.filter(
        (page) =>
            page.kind === 'page' &&
            (upright.get(keyOf(page.fileId, page.pageIndex)) ?? page.rotation) !== page.rotation,
    );

    const fixRotation = () => {
        const ids = new Set(turned.map((page) => page.id));
        change(
            pages.map((page) =>
                page.kind === 'page' && ids.has(page.id)
                    ? { ...page, rotation: upright.get(keyOf(page.fileId, page.pageIndex)) ?? page.rotation }
                    : page,
            ),
            `Turned ${pagesWord(ids.size)} upright`,
        );
    };

    const selectParity = (parity: 'odd' | 'even') => {
        const ids = pagesAtParity(pages, parity);
        select(ids, `Selected ${ids.length} ${parity} ${ids.length === 1 ? 'page' : 'pages'}`);
        board.setAnchor(null);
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

    // Undo and redo work from anywhere on the page except text fields.
    useEffect(() => {
        if (files.length === 0) return;
        const onKey = (event: globalThis.KeyboardEvent) => {
            if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== 'z') return;
            if (isEditable(event.target) || event.defaultPrevented) return;
            event.preventDefault();
            setDragged(false);
            if (event.shiftKey) redo();
            else undo();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [files.length, undo, redo]);

    const downloadAll = (compact: boolean) => (
        <Button
            onClick={() => void save(pages, '')}
            disabled={saving || pages.length === 0 || pendingLoads > 0}
            className={cn('font-semibold', compact ? 'h-11 px-4' : 'h-12 w-full text-base')}
        >
            <DownloadSimple className="size-4.5" weight="bold" aria-hidden="true" />
            <span className={cn(compact ? 'sr-only sm:not-sr-only sm:ml-2' : 'ml-2')}>
                {saving ? 'Saving…' : 'Download PDF'}
            </span>
        </Button>
    );

    const dropOverlay = droppingOnPage && (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-primary bg-primary-50/90"
        >
            <p className="text-lg font-semibold text-brand">
                {files.length === 0 ? 'Drop PDFs to open them' : 'Drop PDFs to add their pages'}
            </p>
        </div>
    );

    if (files.length === 0) {
        return (
            <div className="space-y-3">
                <p className="text-center text-gray-600">
                    Open one or more PDFs to see every page side by side. Drag them into order, rotate, delete or add
                    pages, then download one file with its bookmarks and links still working.
                </p>
                <PdfUploader isDragActive={isDragActive} getRootProps={getRootProps} getInputProps={getInputProps} />
                <DriveLinkImport onFile={(file) => void onDrop([file], [])} disabled={pendingLoads > 0} />
                <p role="status" className="text-center text-sm text-gray-600">
                    {pendingLoads > 0 ? 'Reading files…' : ''}
                </p>
                {error && (
                    <p role="alert" className="text-center text-sm text-error-600">
                        {error}
                    </p>
                )}
                {dropOverlay}
            </div>
        );
    }

    const totalSize = files.reduce((sum, file) => sum + file.size, 0);
    const scanning = scan !== null;

    return (
        <div
            className="grid grid-cols-1 gap-6 lg:grid-cols-4"
            // A click or key that is not part of a drag lets Motion animate the next reorder again.
            onPointerDownCapture={() => setDragged(false)}
            onKeyDownCapture={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') setDragged(false);
            }}
        >
            <div className="min-w-0 space-y-6 lg:col-span-3">
                <input {...getInputProps()} />
                <section aria-labelledby="organize-files" className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <StepHeading step={1}>
                            <span id="organize-files">Choose files</span>
                        </StepHeading>
                        <Button variant="outline" onClick={open} disabled={pendingLoads > 0} className="h-11">
                            <Plus className="mr-1.5 size-4" weight="bold" aria-hidden="true" />
                            Add PDF
                        </Button>
                    </div>
                    <ul className="flex flex-wrap gap-2 text-sm">
                        {files.map((file) => (
                            <li
                                key={file.id}
                                className="flex max-w-full items-center gap-2 rounded-lg border border-gray-200 bg-surface py-1.5 pr-3 pl-1.5"
                            >
                                <span
                                    aria-hidden="true"
                                    className="grid h-6 min-w-6 shrink-0 place-items-center rounded-md bg-washi-deep px-1 text-xs font-medium text-ink"
                                >
                                    {file.label}
                                </span>
                                <span className="min-w-0 truncate text-ink" title={file.name}>
                                    <span className="sr-only">{file.label}: </span>
                                    {file.name}
                                </span>
                                <span className="shrink-0 font-mono text-xs text-gray-600 tabular-nums">
                                    {pagesWord(file.pageSizes.length)}, {formatSize(file.size)}
                                </span>
                            </li>
                        ))}
                        {pendingLoads > 0 && <li className="py-1.5 text-gray-600">Reading files…</li>}
                    </ul>
                    <details className="text-sm">
                        <summary className="cursor-pointer py-3 text-gray-600 hover:text-ink">
                            Add from a Google Drive link
                        </summary>
                        <div className="pt-3">
                            <DriveLinkImport onFile={(file) => void onDrop([file], [])} disabled={pendingLoads > 0} />
                        </div>
                    </details>
                </section>

                <section aria-labelledby="organize-arrange" className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <StepHeading step={2}>
                            <span id="organize-arrange">Arrange pages</span>
                        </StepHeading>
                        <p className="text-sm text-gray-600">
                            <span className="font-mono text-ink tabular-nums">{pages.length}</span>{' '}
                            {pages.length === 1 ? 'page' : 'pages'}
                        </p>
                    </div>

                    <BoardToolbar
                        selectedCount={selected.size}
                        canUndo={board.canUndo}
                        canRedo={board.canRedo}
                        busy={saving}
                        onUndo={board.undo}
                        onRedo={board.redo}
                        onRotate={(delta) => rotate(selected, delta)}
                        onDuplicate={duplicate}
                        onInsertBlank={addBlank}
                        onDelete={() => remove(selected)}
                        onExtract={() => void save(selectedPages, '-extract')}
                        download={downloadAll(true)}
                    />

                    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Quick actions">
                        <span className="text-sm text-gray-600">Select</span>
                        <Chip
                            onClick={() =>
                                select(
                                    pages.map((page) => page.id),
                                    `Selected all ${pages.length} pages`,
                                )
                            }
                            disabled={pages.length === 0}
                        >
                            All
                        </Chip>
                        <Chip onClick={() => select([], 'Selection cleared')} disabled={selected.size === 0}>
                            None
                        </Chip>
                        <Chip onClick={() => selectParity('odd')} disabled={pages.length === 0}>
                            Odd
                        </Chip>
                        <Chip onClick={() => selectParity('even')} disabled={pages.length < 2}>
                            Even
                        </Chip>
                        {scanning ? (
                            <Chip onClick={() => scanController.current?.abort()}>
                                Stop finding blanks{' '}
                                <span className="font-mono tabular-nums">{Math.round((scan ?? 0) * 100)}%</span>
                            </Chip>
                        ) : (
                            <Chip onClick={() => void findBlank()} disabled={pages.length === 0}>
                                Blank pages
                            </Chip>
                        )}
                        <span aria-hidden="true" className="mx-1 h-6 w-px bg-gray-200" />
                        <Chip onClick={reverse} disabled={pages.length < 2}>
                            <ArrowsDownUp className="size-4" weight="bold" aria-hidden="true" />
                            {selected.size > 1 ? 'Reverse selected' : 'Reverse all'}
                        </Chip>
                        {turned.length > 0 && (
                            <Chip onClick={fixRotation} tone="accent">
                                <ArrowClockwise className="size-4" weight="bold" aria-hidden="true" />
                                Turn {pagesWord(turned.length)} upright
                            </Chip>
                        )}
                    </div>

                    <p role="status" className="min-h-5 text-sm text-gray-600">
                        {board.status}
                    </p>

                    <div
                        className={cn(
                            'relative min-h-80 rounded-2xl border border-gray-200 bg-washi p-2 sm:p-3',
                            droppingOnPage && 'border-primary',
                        )}
                    >
                        {pages.length > 0 ? (
                            <PageBoard
                                pages={pages}
                                files={files}
                                selected={selected}
                                anchor={board.anchor}
                                focusId={board.focusId}
                                thumbnail={thumbnail}
                                onSelect={(ids, anchor) => {
                                    select(ids);
                                    board.setAnchor(anchor);
                                }}
                                onToggle={board.toggle}
                                onFocus={board.setFocusId}
                                onMove={move}
                                onRotate={rotate}
                                onDelete={remove}
                                dragged={dragged}
                                onDragStateChange={setDragged}
                            />
                        ) : (
                            <div className="grid min-h-72 place-items-center text-center">
                                <div className="space-y-3">
                                    <p className="text-gray-600">Every page was deleted.</p>
                                    <div className="flex justify-center gap-2">
                                        <Button variant="outline" onClick={board.undo} disabled={!board.canUndo}>
                                            Undo
                                        </Button>
                                        <Button variant="outline" onClick={open}>
                                            <Plus className="mr-2 size-4" weight="bold" aria-hidden="true" />
                                            Add PDF
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <p className="hidden text-sm text-gray-600 sm:block">
                        Click to select, <Key>Shift</Key> or <Key>Ctrl</Key> click to select more. Drag to move, or drop
                        PDFs anywhere on the page to add them. With the keyboard: arrows move between pages,{' '}
                        <Key>Space</Key> selects, <Key>Enter</Key> picks a page up and drops it.
                    </p>
                </section>
            </div>

            <aside className="lg:col-span-1">
                <section aria-labelledby="organize-save" className="panel space-y-4 p-5 lg:sticky lg:top-24">
                    <StepHeading step={3}>
                        <span id="organize-save">Download</span>
                    </StepHeading>
                    <div className="space-y-2">
                        <label htmlFor="organize-name" className="block text-sm font-medium text-ink">
                            File name
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                id="organize-name"
                                name="fileName"
                                value={outputName}
                                onChange={(event) => setOutputName(event.target.value)}
                                className="field min-w-0 flex-1"
                                spellCheck={false}
                                autoComplete="off"
                            />
                            <span className="font-mono text-sm text-gray-600">.pdf</span>
                        </div>
                    </div>
                    {downloadAll(false)}
                    {saving && (
                        <Button variant="outline" className="h-11 w-full" onClick={cancelSave}>
                            Cancel
                        </Button>
                    )}
                    <dl className="space-y-1.5 text-sm">
                        <div className="flex justify-between gap-2 border-b border-dashed border-gray-200 pb-1.5">
                            <dt className="text-gray-600">Pages</dt>
                            <dd className="font-mono text-ink tabular-nums">{pages.length}</dd>
                        </div>
                        <div className="flex justify-between gap-2 border-b border-dashed border-gray-200 pb-1.5">
                            <dt className="text-gray-600">Files in</dt>
                            <dd className="font-mono text-ink tabular-nums">{formatSize(totalSize)}</dd>
                        </div>
                        {lastSaved && (
                            <div className="flex justify-between gap-2">
                                <dt className="min-w-0 truncate text-gray-600" title={lastSaved.name}>
                                    Saved {lastSaved.name}
                                </dt>
                                <dd className="shrink-0 font-mono text-ink tabular-nums">
                                    {formatSize(lastSaved.size)}
                                </dd>
                            </div>
                        )}
                    </dl>
                    {error && (
                        <p role="alert" className="text-sm text-error-600">
                            {error}
                        </p>
                    )}
                    <Button
                        variant="ghost"
                        onClick={clearAll}
                        className="h-11 w-full text-gray-600 hover:text-error-600"
                    >
                        <Trash className="mr-2 size-4" weight="bold" aria-hidden="true" />
                        Clear all
                    </Button>
                </section>
            </aside>
            {dropOverlay}
        </div>
    );
}

function Key({ children }: { children: string }) {
    return (
        <kbd className="rounded border border-gray-300 bg-surface px-1.5 py-0.5 font-sans text-xs font-medium text-ink">
            {children}
        </kbd>
    );
}

function Chip({
    children,
    onClick,
    disabled,
    tone = 'plain',
}: {
    children: ReactNode;
    onClick: () => void;
    disabled?: boolean;
    tone?: 'plain' | 'accent';
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={cn(
                'inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40',
                tone === 'accent'
                    ? 'border-primary bg-primary-50 text-brand hover:bg-primary-100'
                    : 'border-gray-300 bg-surface text-ink hover:bg-washi-deep',
            )}
        >
            {children}
        </button>
    );
}
