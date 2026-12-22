'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { DownloadSimple, FolderOpen, Trash } from '@phosphor-icons/react/dist/ssr';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { DuplicatePhotosScene } from './duplicate-photos-scene';
import { downloadAll, save } from '@/lib/batch-download';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
import { groupPhotos, toCsv, type Photo } from '../lib/group';
import { deleteFiles, isPhoto, picker, readFolder, scan, type Entry } from '../lib/scan';
import { Thumb } from './thumb';

const PAGE = 50;
/** A ZIP is built in memory. */
const MAX_ZIP_BYTES = 1024 * 1024 * 1024;

const size = (bytes: number) =>
    bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const count = (n: number, noun: string) => `${n.toLocaleString('en-US')} ${noun}${n === 1 ? '' : 's'}`;
// The browser's support never changes; the server renders without it
const never = () => () => {};
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

interface Library {
    entries: Entry[];
    photos: Photo[];
    failed: string[];
    root?: FileSystemDirectoryHandle;
    seconds: number;
}

export function DuplicatePhotos() {
    const [library, setLibrary] = useState<Library | null>(null);
    const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
    const [threshold, setThreshold] = useState(82);
    const [overrides, setOverrides] = useState<Record<number, 'keep' | 'remove'>>({});
    const [shown, setShown] = useState(PAGE);
    const [confirming, setConfirming] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const cancel = useRef<() => void>(() => {});
    const canOpenFolder = useSyncExternalStore(
        never,
        () => Boolean(picker()),
        () => false,
    );

    useEffect(() => () => cancel.current(), []);

    const level = useDeferredValue(threshold);
    const groups = useMemo(() => (library ? groupPhotos(library.photos, level) : []), [library, level]);
    // Unless marked otherwise, the first of a group stays and its copies go
    const removed = useMemo(
        () =>
            new Set(
                groups.flatMap((group) =>
                    group.filter((p, i) => (overrides[p.id] ?? (i ? 'remove' : 'keep')) === 'remove').map((p) => p.id),
                ),
            ),
        [groups, overrides],
    );
    const removedBytes = library?.photos.reduce((sum, p) => sum + (removed.has(p.id) ? p.bytes : 0), 0) ?? 0;
    const keepers = library?.photos.filter((p) => !removed.has(p.id)) ?? [];
    const keeperBytes = keepers.reduce((sum, p) => sum + p.bytes, 0);

    const start = async (entries: Entry[], root?: FileSystemDirectoryHandle) => {
        cancel.current();
        setLibrary(null);
        setOverrides({});
        setShown(PAGE);
        setConfirming(false);
        setNotice(null);
        setError(null);
        if (!entries.length) {
            setError('No JPG, PNG, WebP, GIF, BMP or AVIF photos were found there.');
            return;
        }
        const began = performance.now();
        setProgress({ done: 0, total: entries.length });
        const job = scan(entries, (done) => setProgress({ done, total: entries.length }));
        cancel.current = () => {
            job.cancel();
            setProgress(null);
        };
        try {
            const found = await job.result;
            setLibrary({ entries, root, seconds: (performance.now() - began) / 1000, ...found });
        } catch (failure) {
            setError(message(failure));
        }
        setProgress(null);
    };

    const chooseFolder = async () => {
        const open = picker();
        if (!open) return;
        try {
            const root = await open({ mode: 'read' });
            await start(await readFolder(root), root);
        } catch (failure) {
            if (!(failure instanceof DOMException && failure.name === 'AbortError')) setError(message(failure));
        }
    };

    const toEntries = (files: File[]) =>
        files
            .filter((file) => isPhoto(file.name))
            .map((file) => ({
                file,
                path: (file as File & { path?: string }).path?.replace(/^\.?\//, '') ?? file.name,
            }));
    const fromFiles = (files: File[]) => void start(toEntries(files));
    /** A Drive import brings one file, which would be nothing to compare on its own. */
    const addPhotos = (files: File[]) => void start([...(library?.entries ?? []), ...toEntries(files)]);

    const dropzone = useDropzone({ onDrop: fromFiles });

    const exportList = () => {
        if (!library) return;
        save(new Blob([toCsv(library.photos, groups, removed)], { type: 'text/csv' }), 'duplicate-photos.csv');
    };

    const exportKeepers = async () => {
        if (!library) return;
        setError(null);
        try {
            await downloadAll(
                keepers.map((p) => ({ name: p.name, blob: library.entries[p.id].file })),
                'kept-photos.zip',
            );
        } catch (failure) {
            setError(`The ZIP could not be made: ${message(failure)}`);
        }
    };

    const remove = async () => {
        if (!library?.root) return;
        setConfirming(false);
        setError(null);
        try {
            const gone = new Set(await deleteFiles(library.root, library.entries, [...removed]));
            setNotice(
                `Deleted ${count(gone.size, 'file')}.` +
                    (gone.size < removed.size ? ` ${removed.size - gone.size} changed or could not be deleted.` : ''),
            );
            setLibrary({ ...library, photos: library.photos.filter((p) => !gone.has(p.id)) });
        } catch (failure) {
            setError(message(failure));
        }
    };

    return (
        <div className="w-full space-y-5">
            {library ? (
                <div className="flex flex-wrap items-center gap-3">
                    <AddFiles
                        dropzone={dropzone}
                        label="Choose other photos"
                        inputId="photo-files"
                        // A Drive file is not in an opened folder, so it is only offered beside picked photos.
                        drive={library.root ? undefined : { onFiles: addPhotos }}
                    />
                    {canOpenFolder && (
                        <button type="button" className="btn-secondary" onClick={() => void chooseFolder()}>
                            <FolderOpen className="size-4" weight="bold" aria-hidden="true" />
                            Open a folder
                        </button>
                    )}
                </div>
            ) : (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a folder or photos here"
                    hint="JPG, PNG, WebP, GIF, BMP and AVIF. Nothing is uploaded"
                    action="Choose photos"
                    inputId="photo-files"
                    scene={<DuplicatePhotosScene />}
                    onFiles={fromFiles}
                    drive={false}
                >
                    {canOpenFolder && (
                        <button type="button" className="link-action" onClick={() => void chooseFolder()}>
                            Open a folder
                        </button>
                    )}
                </StartSheet>
            )}

            {progress && (
                <div className="space-y-2">
                    <p role="status" className="text-[0.9375rem] text-ink">
                        Reading {progress.done.toLocaleString('en-US')} of {count(progress.total, 'photo')}
                    </p>
                    <progress className="w-full accent-primary" value={progress.done} max={progress.total} />
                    <button type="button" className="btn-secondary" onClick={() => cancel.current()}>
                        Cancel
                    </button>
                </div>
            )}
            {error && (
                <p role="alert" className="font-medium text-error-600">
                    {error}
                </p>
            )}
            {notice && (
                <p role="status" className="text-ink">
                    {notice}
                </p>
            )}

            {library && (
                <>
                    <div className="space-y-4">
                        <p className="text-xl font-semibold text-pretty text-ink">
                            {count(library.photos.length, 'photo')} read in {library.seconds.toFixed(1)} s ·{' '}
                            <strong>{count(groups.length, 'group')}</strong> of look-alikes · {removed.size} marked to
                            remove ({size(removedBytes)})
                            {library.failed.length > 0 && ` · ${count(library.failed.length, 'file')} unreadable`}
                        </p>
                        <label className="block max-w-md space-y-1 font-medium text-ink">
                            <span className="flex justify-between">
                                How alike
                                <span className="font-normal text-gray-600">{threshold}%</span>
                            </span>
                            <input
                                type="range"
                                className="w-full accent-primary"
                                min={70}
                                max={100}
                                value={threshold}
                                onChange={(event) => {
                                    setThreshold(Number(event.target.value));
                                    setConfirming(false);
                                }}
                            />
                        </label>
                        <div className="flex flex-wrap gap-3">
                            <button type="button" className="btn-primary" onClick={exportList}>
                                <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                Export list (CSV)
                            </button>
                            <button
                                type="button"
                                className="btn-secondary"
                                disabled={keeperBytes > MAX_ZIP_BYTES}
                                onClick={() => void exportKeepers()}
                            >
                                <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                ZIP of kept photos ({size(keeperBytes)})
                            </button>
                            {library.root && removed.size > 0 && !confirming && (
                                <button type="button" className="btn-secondary" onClick={() => setConfirming(true)}>
                                    <Trash className="size-4" weight="bold" aria-hidden="true" />
                                    Delete marked files…
                                </button>
                            )}
                        </div>
                        {confirming && (
                            <div role="alertdialog" aria-label="Confirm deletion" className="panel space-y-3 p-4">
                                <p className="text-ink">
                                    Delete {count(removed.size, 'file')} ({size(removedBytes)}) from “
                                    {library.root?.name}”? They do not go to the trash and cannot be brought back.
                                </p>
                                <div className="mt-3 flex gap-3">
                                    <button type="button" className="btn-primary" onClick={() => void remove()}>
                                        Delete for good
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        onClick={() => setConfirming(false)}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}
                        {!library.root && (
                            <p className="text-[0.9375rem] text-gray-600">
                                Files are not touched. {canOpenFolder && 'To delete from disk, use “Open a folder”.'}
                            </p>
                        )}
                    </div>

                    {groups.slice(0, shown).map((group, g) => (
                        <section
                            key={group[0].id}
                            className="space-y-3 border-t border-dashed border-gray-300 pt-5"
                            aria-label={`Group ${g + 1}`}
                        >
                            <h2 className="text-lg font-semibold text-ink">Group {g + 1}</h2>
                            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 min-[54rem]:grid-cols-5">
                                {group.map((p) => {
                                    const goes = removed.has(p.id);
                                    return (
                                        <li key={p.id} className="space-y-1.5">
                                            <div
                                                className={cn(
                                                    'aspect-square overflow-hidden border-4',
                                                    goes ? 'border-error-600 opacity-60' : 'border-primary',
                                                )}
                                            >
                                                <Thumb file={library.entries[p.id].file} alt={p.path} />
                                            </div>
                                            <p className="truncate text-[0.9375rem] text-ink" title={p.path}>
                                                {p.name}
                                            </p>
                                            <p className="text-[0.9375rem] text-gray-600">
                                                {p.width} × {p.height} · {size(p.bytes)}
                                            </p>
                                            <label className="flex min-h-11 items-center gap-2 text-[0.9375rem] text-ink">
                                                <input
                                                    className="size-[1.125rem] accent-primary"
                                                    type="checkbox"
                                                    checked={!goes}
                                                    onChange={(event) => {
                                                        setConfirming(false);
                                                        setOverrides({
                                                            ...overrides,
                                                            [p.id]: event.target.checked ? 'keep' : 'remove',
                                                        });
                                                    }}
                                                />
                                                Keep
                                            </label>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    ))}
                    {groups.length > shown && (
                        <button type="button" className="btn-secondary" onClick={() => setShown(shown + PAGE)}>
                            Show more groups ({groups.length - shown} left)
                        </button>
                    )}
                    {groups.length === 0 && <p className="text-lg text-gray-700">No look-alikes at this level</p>}
                </>
            )}
        </div>
    );
}
