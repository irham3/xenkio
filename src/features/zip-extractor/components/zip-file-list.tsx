'use client';

import { ZipDownloadProgress, ZipFileEntry } from '../types';
import { displayName, formatSize } from '../lib/zip-utils';
import { Folder, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { AddFiles } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import { ZIP_ACCEPT } from './zip-uploader';
import { ZipEntryPreview } from './zip-entry-preview';
import { useState, useMemo } from 'react';

interface ZipFileListProps {
    files: ZipFileEntry[];
    zipName: string;
    progress: ZipDownloadProgress | null;
    onDownload: (entries: ZipFileEntry[]) => void;
    onOpen: (file: File) => void;
}

// Rendering every row of a very large archive would freeze the page.
const PAGE_SIZE = 500;
// Above this many files, "download all" asks before filling the downloads folder.
const CONFIRM_FILE_COUNT = 20;

export function ZipFileList({ files, zipName, progress, onDownload, onOpen }: ZipFileListProps) {
    const dropzone = useDropzone({
        onDrop: ([file]: File[]) => file && onOpen(file),
        onDropRejected: () => toast.error('Choose a single .zip file.'),
        accept: ZIP_ACCEPT,
        multiple: false,
    });
    const [search, setSearch] = useState('');
    const [limit, setLimit] = useState(PAGE_SIZE);

    const filteredFiles = useMemo(() => {
        return files.filter((f) => f.path.toLowerCase().includes(search.toLowerCase()));
    }, [files, search]);

    const matches = filteredFiles.filter((f) => !f.isDirectory);
    const fileCount = files.filter((f) => !f.isDirectory).length;
    const totalSize = files.reduce((sum, f) => sum + (f.size ?? 0), 0);

    const downloadAll = () => {
        const size = formatSize(matches.reduce((sum, f) => sum + (f.size ?? 0), 0));
        if (
            matches.length > CONFIRM_FILE_COUNT &&
            !window.confirm(
                `This starts ${matches.length} separate downloads (${size}). Your browser may ask you to allow them. Continue?`,
            )
        ) {
            return;
        }
        onDownload(matches);
    };

    return (
        <div className="w-full space-y-5">
            <div>
                <h2 className="text-xl font-semibold break-all text-ink">{zipName}</h2>
                <p className="text-gray-600">
                    {fileCount} {fileCount === 1 ? 'file' : 'files'}, {formatSize(totalSize)} uncompressed
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={downloadAll}
                    disabled={progress !== null || matches.length === 0}
                    className="btn-primary min-h-12"
                >
                    <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
                    <span aria-live="polite">
                        {progress
                            ? `Extracting ${progress.done + 1} of ${progress.total}`
                            : search
                              ? `Download matches (${matches.length})`
                              : 'Download all'}
                    </span>
                </button>
                <input
                    type="search"
                    aria-label="Search files by name"
                    placeholder="Search files inside zip..."
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        setLimit(PAGE_SIZE);
                    }}
                    className="field w-full sm:ml-auto sm:w-72"
                />
            </div>

            <ul className="scrollbar-themed max-h-[600px] divide-y divide-dashed divide-gray-300 overflow-auto">
                {filteredFiles.slice(0, limit).map((file) => (
                    <li key={file.path} className="flex items-center gap-3 py-2">
                        {file.isDirectory ? (
                            <span className="flex w-11 shrink-0 justify-center">
                                <Folder className="size-6 text-amber-600" weight="bold" aria-hidden="true" />
                            </span>
                        ) : (
                            <ZipEntryPreview entry={file} />
                        )}
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-ink" title={displayName(file.path)}>
                                {displayName(file.path)}
                            </p>
                            <p className="text-[0.9375rem] text-gray-600">
                                {file.isDirectory ? 'Directory' : file.size !== undefined && formatSize(file.size)}
                            </p>
                        </div>
                        {!file.isDirectory && (
                            <button
                                type="button"
                                onClick={() => onDownload([file])}
                                disabled={progress !== null}
                                aria-label={`Download ${file.name}`}
                                className="link-action shrink-0"
                            >
                                Download
                            </button>
                        )}
                    </li>
                ))}
            </ul>
            {filteredFiles.length === 0 && <p className="text-gray-600">No files match your search</p>}
            {filteredFiles.length > limit && (
                <button type="button" onClick={() => setLimit(limit + PAGE_SIZE)} className="link-action">
                    Show more ({filteredFiles.length - limit} hidden)
                </button>
            )}

            <AddFiles dropzone={dropzone} label="Choose another ZIP" drive={{ onFiles: ([file]) => onOpen(file) }} />
        </div>
    );
}
