'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { ArrowsDownUp, DownloadSimple, Plus, Trash } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
import { StepHeading } from '@/components/tools/step-heading';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { describeLoadError, downloadBlob, formatSize, pdfBlob } from '@/features/merge-pdf/lib/pdf-utils';
import { PdfUploader } from '@/features/merge-pdf/components/pdf-uploader';
import {
    BoardPage,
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
import { useBoard } from '../hooks/use-board';
import { keyOf, usePageRenderer } from '../hooks/use-page-renderer';
import { OrganizeFile } from '../types';
import { BoardToolbar } from './board-toolbar';
import { PageBoard } from './page-board';
import { visibleSize } from './page-card';

const A4 = { width: 595.28, height: 841.89 };

const pagesWord = (count: number) => `${count} page${count === 1 ? '' : 's'}`;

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
    const board = useBoard();
    const { pages, selected, change, update, select, setStatus, undo, redo } = board;
    const { thumbnail, measureInk, reset } = usePageRenderer(files);
    const filesRef = useRef(files);
    const saveController = useRef<AbortController | null>(null);
    const scanController = useRef<AbortController | null>(null);
    // Bumped by "Clear all" so files still being read are not added afterwards.
    const listVersion = useRef(0);

    const cancelSave = useCallback(() => saveController.current?.abort(), []);
    useLeaveGuard(saving, cancelSave);

    useEffect(() => {
        filesRef.current = files;
    }, [files]);

    // pdf.js documents hold workers and memory; free them when the tool goes away.
    useEffect(
        () => () => {
            saveController.current?.abort();
            scanController.current?.abort();
            filesRef.current.forEach((file) => void file.preview?.loadingTask.destroy());
        },
        [],
    );

    const fileById = useMemo(() => new Map(files.map((file) => [file.id, file])), [files]);
    const selectedPages = useMemo(() => pages.filter((page) => selected.has(page.id)), [pages, selected]);

    const onDrop = useCallback(
        async (accepted: File[], rejections: FileRejection[]) => {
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
        },
        [update],
    );

    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        accept: { 'application/pdf': ['.pdf'] },
        noClick: files.length > 0,
        noKeyboard: files.length > 0,
    });

    const clearAll = () => {
        listVersion.current += 1;
        scanController.current?.abort();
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
            downloadBlob(pdfBlob(bytes), `${base}${suffix}.pdf`);
            setStatus(`Saved ${pagesWord(subset.length)}`);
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
                {saving ? 'Saving...' : 'Download PDF'}
            </span>
        </Button>
    );

    if (files.length === 0) {
        return (
            <div className="space-y-3">
                <PdfUploader isDragActive={isDragActive} getRootProps={getRootProps} getInputProps={getInputProps} />
                <DriveLinkImport onFile={(file) => void onDrop([file], [])} disabled={pendingLoads > 0} />
                <p role="status" className="text-center text-sm text-gray-600">
                    {pendingLoads > 0 ? 'Reading files...' : ''}
                </p>
                {error && (
                    <p role="alert" className="text-center text-sm text-error-600">
                        {error}
                    </p>
                )}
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
            <div className="min-w-0 space-y-4 lg:col-span-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <StepHeading step={1}>Arrange pages</StepHeading>
                    <p className="text-sm text-gray-600">
                        <span className="font-mono text-ink tabular-nums">{pages.length}</span> pages
                        <span aria-hidden="true" className="px-1.5 text-gray-300">
                            /
                        </span>
                        <span className="font-mono tabular-nums">{formatSize(totalSize)}</span>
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

                <div
                    {...getRootProps({ onClick: (event) => event.stopPropagation() })}
                    className={cn(
                        'relative min-h-80 rounded-2xl border border-gray-200 bg-washi p-2 sm:p-3',
                        isDragActive && 'border-primary bg-primary-50',
                    )}
                >
                    <input {...getInputProps()} />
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
                    {isDragActive && (
                        <div className="absolute inset-0 z-30 grid place-items-center rounded-2xl bg-primary-50/90">
                            <p className="text-lg font-semibold text-brand">Drop PDFs to add their pages</p>
                        </div>
                    )}
                </div>

                <p className="hidden text-sm text-gray-600 sm:block">
                    Click to select, <Key>Shift</Key> or <Key>Ctrl</Key> click to select more. Drag to move. With the
                    keyboard: arrows move between pages, <Key>Space</Key> selects, <Key>Enter</Key> picks a page up and
                    drops it.
                </p>
            </div>

            <aside className="space-y-4 lg:col-span-1">
                <div className="panel space-y-5 p-5 lg:sticky lg:top-24">
                    <section aria-labelledby="organize-files" className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <h3 id="organize-files" className="font-semibold text-ink">
                                Files
                            </h3>
                            <Button variant="outline" size="sm" onClick={open} disabled={pendingLoads > 0}>
                                <Plus className="mr-1.5 size-4" weight="bold" aria-hidden="true" />
                                Add PDF
                            </Button>
                        </div>
                        <ul className="text-sm">
                            {files.map((file) => (
                                <li
                                    key={file.id}
                                    className="flex items-center gap-2 border-b border-dashed border-gray-200 py-2 last:border-b-0"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="grid h-6 min-w-6 shrink-0 place-items-center rounded-md bg-washi-deep px-1 text-xs font-medium text-ink"
                                    >
                                        {file.label}
                                    </span>
                                    <span className="min-w-0 flex-1 truncate text-ink" title={file.name}>
                                        <span className="sr-only">{file.label}: </span>
                                        {file.name}
                                    </span>
                                    <span className="shrink-0 font-mono text-xs text-gray-600 tabular-nums">
                                        {file.pageSizes.length}p
                                    </span>
                                </li>
                            ))}
                        </ul>
                        {pendingLoads > 0 && <p className="text-sm text-gray-600">Reading files...</p>}
                    </section>

                    <section aria-labelledby="organize-select" className="space-y-2">
                        <h3 id="organize-select" className="font-semibold text-ink">
                            Select
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            <Chip
                                onClick={() =>
                                    select(
                                        pages.map((page) => page.id),
                                        `Selected all ${pages.length} pages`,
                                    )
                                }
                            >
                                All
                            </Chip>
                            <Chip onClick={() => select([], 'Selection cleared')} disabled={selected.size === 0}>
                                None
                            </Chip>
                            <Chip onClick={() => selectParity('odd')}>Odd</Chip>
                            <Chip onClick={() => selectParity('even')}>Even</Chip>
                            {scanning ? (
                                <Chip onClick={() => scanController.current?.abort()}>
                                    Stop{' '}
                                    <span className="font-mono tabular-nums">{Math.round((scan ?? 0) * 100)}%</span>
                                </Chip>
                            ) : (
                                <Chip onClick={() => void findBlank()} disabled={pages.length === 0}>
                                    Blank pages
                                </Chip>
                            )}
                        </div>
                    </section>

                    <section aria-labelledby="organize-order" className="space-y-2">
                        <h3 id="organize-order" className="font-semibold text-ink">
                            Order
                        </h3>
                        <Button variant="outline" className="w-full" onClick={reverse} disabled={pages.length < 2}>
                            <ArrowsDownUp className="mr-2 size-4" weight="bold" aria-hidden="true" />
                            {selected.size > 1 ? 'Reverse selected' : 'Reverse all'}
                        </Button>
                    </section>

                    <section
                        aria-labelledby="organize-save"
                        className="space-y-3 border-t border-dashed border-gray-200 pt-5"
                    >
                        <label id="organize-save" htmlFor="organize-name" className="block font-medium text-ink">
                            File name
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                id="organize-name"
                                value={outputName}
                                onChange={(event) => setOutputName(event.target.value)}
                                className="field min-w-0 flex-1"
                                spellCheck={false}
                                autoComplete="off"
                            />
                            <span className="font-mono text-sm text-gray-600">.pdf</span>
                        </div>
                        {downloadAll(false)}
                        {saving && (
                            <Button variant="outline" className="w-full" onClick={cancelSave}>
                                Cancel
                            </Button>
                        )}
                        {error && (
                            <p role="alert" className="text-sm text-error-600">
                                {error}
                            </p>
                        )}
                        <Button
                            variant="ghost"
                            onClick={clearAll}
                            className="w-full text-gray-600 hover:text-error-600"
                        >
                            <Trash className="mr-2 size-4" weight="bold" aria-hidden="true" />
                            Clear all
                        </Button>
                    </section>
                </div>
            </aside>

            <p role="status" className="sr-only">
                {board.status}
            </p>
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

function Chip({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-gray-300 bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-washi-deep focus-visible:outline-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40"
        >
            {children}
        </button>
    );
}
