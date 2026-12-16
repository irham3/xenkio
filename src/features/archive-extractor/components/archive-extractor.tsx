'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { DownloadSimple, FileArchive, LockSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { DriveLinkImport } from '@/components/shared';
import { displayName, downloadNames, formatSize } from '@/features/zip-extractor/lib/zip-utils';
import { save } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
import { createArchive, type Archive, type ArchiveFile, type Listing } from '../lib/client';

/** The archive is held in memory while it is open. */
const MAX_ARCHIVE_BYTES = 1024 ** 3;
const ROW_LIMIT = 500;

function explain(error: unknown): string {
    const message = error instanceof Error ? error.message : String(error);
    if (/incorrect passphrase|too many incorrect/i.test(message)) return 'That password is not right.';
    if (/passphrase required/i.test(message)) return 'Enter the password to unpack these files.';
    if (/encrypt/i.test(message)) {
        return 'This archive is encrypted. Only password-protected ZIP files can be opened, not RAR or 7z.';
    }
    if (/unrecognized archive format/i.test(message)) return 'This is not an archive the reader recognises.';
    return message;
}

export function ArchiveExtractor() {
    const ready = useDownloaded('libarchive');
    const archive = useRef<Archive | null>(null);
    const [name, setName] = useState('');
    const [listing, setListing] = useState<Listing | null>(null);
    const [password, setPassword] = useState('');
    const [query, setQuery] = useState('');
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => () => archive.current?.dispose(), []);

    const reset = () => {
        archive.current?.dispose();
        archive.current = null;
        setName('');
        setListing(null);
        setPassword('');
        setQuery('');
        setBusy(null);
        setError(null);
    };

    const attempt = async (label: string, job: (current: Archive) => Promise<void>) => {
        const current = archive.current;
        if (!current) return;
        setBusy(label);
        setError(null);
        try {
            await job(current);
        } catch (failure) {
            // A stopped or replaced archive has nothing to report.
            if (archive.current === current) setError(explain(failure));
        } finally {
            if (archive.current === current) setBusy(null);
        }
    };

    const open = (file: File) => {
        reset();
        if (file.size > MAX_ARCHIVE_BYTES) {
            setError('This archive is over 1 GB, too large to hold in a tab.');
            return;
        }
        archive.current = createArchive();
        setName(file.name);
        void attempt('Reading the archive', async (current) => {
            const found = await current.open(await file.arrayBuffer());
            if (archive.current === current) setListing(found);
        });
    };

    const download = (file: ArchiveFile) =>
        void attempt(`Unpacking ${displayName(file.path)}`, async (current) =>
            save(await current.file(file.index, password), downloadNames([file.path])[0]),
        );

    const downloadZip = (event?: FormEvent) => {
        event?.preventDefault();
        void attempt('Unpacking all files', async (current) =>
            save(await current.zip(password), `${name.replace(/(\.tar)?\.[^.]+$/, '')}.zip`),
        );
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: ([file]) => file && open(file),
        multiple: false,
        disabled: !ready,
    });

    const matches = listing?.files.filter((file) => file.path.toLowerCase().includes(query.trim().toLowerCase())) ?? [];
    const total = listing?.files.reduce((sum, file) => sum + file.size, 0) ?? 0;

    return (
        <div className="w-full space-y-4">
            <DownloadRows ids={['libarchive']} />

            {error && (
                <p
                    role="alert"
                    className="rounded-2xl border border-error-500/40 bg-error-50 p-4 text-sm text-error-600"
                >
                    {error}
                </p>
            )}

            {!name ? (
                <>
                    <div
                        {...getRootProps({ role: 'button', 'aria-label': 'Choose or drop an archive' })}
                        className={cn(
                            'dropzone cursor-pointer px-6 py-12 text-center',
                            isDragActive && 'border-primary bg-primary-50',
                            !ready && 'cursor-not-allowed opacity-60',
                        )}
                    >
                        <input {...getInputProps()} />
                        <FileArchive className="mx-auto size-10 text-brand" weight="bold" />
                        <h2 className="mt-4 text-lg font-semibold text-ink">
                            {ready ? 'Drop an archive or click to browse' : 'Download the reader above first'}
                        </h2>
                        <p className="mt-2 text-sm text-gray-600">RAR, 7z, ZIP, TAR, tar.gz, tar.xz, tar.zst, ISO</p>
                    </div>
                    {ready && <DriveLinkImport onFile={open} />}
                </>
            ) : (
                <div className="space-y-4 rounded-2xl border border-gray-200 bg-surface p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                            <h2 className="truncate font-semibold text-ink">{name}</h2>
                            {listing && (
                                <p className="text-sm text-gray-600">
                                    {listing.files.length} {listing.files.length === 1 ? 'file' : 'files'},{' '}
                                    {formatSize(total)} unpacked
                                    {listing.skipped > 0 && `, ${listing.skipped} links left out`}
                                </p>
                            )}
                        </div>
                        <button type="button" onClick={reset} className="btn-secondary">
                            {busy ? 'Stop' : 'Open another'}
                        </button>
                    </div>

                    {busy && (
                        <p role="status" className="text-sm text-gray-600">
                            {busy}…
                        </p>
                    )}

                    {listing && listing.files.length === 0 && (
                        <p className="text-sm text-gray-600">There are no files in this archive.</p>
                    )}

                    {listing && listing.files.length > 0 && (
                        <>
                            <form onSubmit={downloadZip} className="flex flex-wrap items-end gap-3">
                                {listing.locked && (
                                    <label className="space-y-1 text-sm text-gray-600">
                                        <span className="flex items-center gap-1">
                                            <LockSimple weight="bold" /> Password
                                        </span>
                                        <input
                                            type="password"
                                            autoComplete="off"
                                            value={password}
                                            onChange={(event) => setPassword(event.target.value)}
                                            className="field text-sm"
                                        />
                                    </label>
                                )}
                                <button type="submit" disabled={!!busy} className="btn-primary">
                                    <DownloadSimple weight="bold" /> Download all as ZIP
                                </button>
                                <input
                                    type="search"
                                    aria-label="Filter files"
                                    placeholder="Filter files"
                                    value={query}
                                    onChange={(event) => setQuery(event.target.value)}
                                    className="field ml-auto text-sm"
                                />
                            </form>
                            <ul className="max-h-[28rem] divide-y divide-gray-200 overflow-auto">
                                {matches.slice(0, ROW_LIMIT).map((file) => (
                                    <li key={file.index} className="flex items-center gap-3 py-2 text-sm">
                                        <span className="min-w-0 flex-1 break-all text-ink">
                                            {displayName(file.path)}
                                        </span>
                                        <span className="shrink-0 tabular-nums text-gray-600">
                                            {formatSize(file.size)}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label={`Download ${displayName(file.path)}`}
                                            disabled={!!busy}
                                            onClick={() => download(file)}
                                            className="shrink-0 rounded-lg p-2 text-brand hover:bg-primary-50 disabled:opacity-40"
                                        >
                                            <DownloadSimple className="size-4" weight="bold" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            {matches.length > ROW_LIMIT && (
                                <p className="text-sm text-gray-600">
                                    Showing {ROW_LIMIT} of {matches.length}. Filter to find the rest.
                                </p>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
