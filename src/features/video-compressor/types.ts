export interface CompressionSettings {
    /** Share of the original size to aim for at the original resolution: 0.3 = 30%. Ignored when targetBytes is set. */
    ratio: number;
    /** Exact output size to aim for, in bytes, for every file; null means "use ratio". */
    targetBytes: number | null;
    /** Output height: 'original' | '1080' | '720' | '480' | '360' | '240' */
    resolution: string;
    /** Audio handling: 'copy' = keep original, 'compress' = re-encode, 'remove' = strip audio */
    audioMode: 'copy' | 'compress' | 'remove';
    /** Audio bitrate in kbps (when re-encoding). */
    audioBitrate: number;
}

export interface CompressionResult {
    size: number;
    /** The result held in memory; null when the file was written straight to disk. */
    blob: Blob | null;
    /** The result for the preview: the blob, or the file just written to disk, which is read lazily. */
    preview: Blob;
    /** Name of the file written to the chosen folder, when written straight to disk. */
    savedAs: string | null;
    fileName: string;
    timeTaken: number;
    /** Something worth knowing about how this file came out, shown under the summary. */
    note: string | null;
}

/** What the file is before compression. */
export interface SourceInfo {
    size: number;
    /** Seconds */
    duration: number;
    width: number;
    height: number;
}
