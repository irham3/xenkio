import type JSZip from 'jszip';

export interface ZipFileEntry {
    name: string;
    /** Uncompressed size declared by the archive; undefined for directories. */
    size: number | undefined;
    isDirectory: boolean;
    path: string;
    source: JSZip.JSZipObject;
}

export interface ZipExtractorState {
    files: ZipFileEntry[];
    zipName: string;
    isExtracting: boolean;
    error: string | null;
}

export interface ZipDownloadProgress {
    done: number;
    total: number;
}
