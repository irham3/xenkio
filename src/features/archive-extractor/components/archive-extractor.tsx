'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { ErrorSlip } from '@/components/tools/spread';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { displayName, downloadNames, formatSize } from '@/features/zip-extractor/lib/zip-utils';
import { save } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { createArchive, type Archive, type ArchiveFile, type Listing } from '../lib/client';
import { ArchiveScene } from './archive-scene';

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

    const dropzone = useDropzone({
        onDrop: ([file]) => file && open(file),
        multiple: false,
        disabled: !ready,
    });

    const matches = listing?.files.filter((file) => file.path.toLowerCase().includes(query.trim().toLowerCase())) ?? [];
    const total = listing?.files.reduce((sum, file) => sum + file.size, 0) ?? 0;

    return (
        <div className="w-full space-y-4">
            <DownloadRows ids={['libarchive']} />

            {error && <ErrorSlip>{error}</ErrorSlip>}

            {!name ? (
                <StartSheet
                    dropzone={dropzone}
                    title={ready ? 'Drop an archive here' : 'Download the reader first'}
                    hint="RAR, 7z, ZIP, TAR, tar.gz, tar.xz, tar.zst or ISO, up to 1 GB"
                    action="Choose an archive"
                    disabled={!ready}
                    drive={ready ? {} : false}
                    onFiles={([file]) => file && open(file)}
                    sample={ready ? { label: 'Try a sample ZIP', files: ['archive'] } : undefined}
                    scene={<ArchiveScene />}
                />
            ) : (
                <div className="space-y-5">
                    <div>
                        <h2 className="text-xl font-semibold break-all text-ink">{name}</h2>
                        {listing && (
                            <p className="text-gray-600">
                                {listing.files.length} {listing.files.length === 1 ? 'file' : 'files'},{' '}
                                {formatSize(total)} unpacked
                                {listing.skipped > 0 && `, ${listing.skipped} links left out`}
                            </p>
                        )}
                    </div>

                    {busy && (
                        <div className="flex flex-wrap items-center gap-3">
                            <p role="status" className="text-gray-600">
                                {busy}…
                            </p>
                            <button type="button" onClick={reset} className="btn-secondary">
                                Stop
                            </button>
                        </div>
                    )}

                    {listing && listing.files.length === 0 && (
                        <p className="text-gray-600">There are no files in this archive.</p>
                    )}

                    {listing && listing.files.length > 0 && (
                        <>
                            <form onSubmit={downloadZip} className="flex flex-wrap items-end gap-3">
                                {listing.locked && (
                                    <label className="block space-y-1 font-medium text-ink">
                                        <span className="block">Password</span>
                                        <input
                                            type="password"
                                            autoComplete="off"
                                            value={password}
                                            onChange={(event) => setPassword(event.target.value)}
                                            className="field font-normal"
                                        />
                                    </label>
                                )}
                                <button type="submit" disabled={!!busy} className="btn-primary min-h-12">
                                    <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
                                    Download all as ZIP
                                </button>
                                <input
                                    type="search"
                                    aria-label="Filter files"
                                    placeholder="Filter files"
                                    value={query}
                                    onChange={(event) => setQuery(event.target.value)}
                                    className="field ml-auto"
                                />
                            </form>
                            <ul className="max-h-[28rem] divide-y divide-dashed divide-gray-300 overflow-auto">
                                {matches.slice(0, ROW_LIMIT).map((file) => (
                                    <li key={file.index} className="flex items-center gap-4 py-1">
                                        <span className="min-w-0 flex-1 break-all text-ink">
                                            {displayName(file.path)}
                                        </span>
                                        <span className="shrink-0 text-gray-600 tabular-nums">
                                            {formatSize(file.size)}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label={`Download ${displayName(file.path)}`}
                                            disabled={!!busy}
                                            onClick={() => download(file)}
                                            className="link-action shrink-0"
                                        >
                                            Download
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            {matches.length > ROW_LIMIT && (
                                <p className="text-gray-600">
                                    Showing {ROW_LIMIT} of {matches.length}. Filter to find the rest.
                                </p>
                            )}
                        </>
                    )}

                    <AddFiles
                        dropzone={dropzone}
                        label="Choose another archive"
                        drive={{ onFiles: ([file]) => open(file) }}
                    />
                </div>
            )}
        </div>
    );
}
