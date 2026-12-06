export interface CompressionSettings {
    /** Share of the original size to aim for at the original resolution: 0.3 = 30%. Ignored when targetBytes is set. */
    ratio: number;
    /** Exact output size to aim for, in bytes; null means "use ratio". */
    targetBytes: number | null;
    /** Output height: 'original' | '1080' | '720' | '480' | '360' | '240' */
    resolution: string;
    /** Audio handling: 'copy' = keep original, 'compress' = re-encode, 'remove' = strip audio */
    audioMode: 'copy' | 'compress' | 'remove';
    /** Audio bitrate in kbps (when re-encoding). */
    audioBitrate: number;
}

export interface CompressionResult {
    /** Download link for a result held in memory; null when the file was written straight to disk. */
    url: string | null;
    size: number;
    blob: Blob | null;
    /** Name of the file the user saved to, when written straight to disk. */
    savedAs: string | null;
    fileName: string;
    timeTaken: number;
}

/** What the file is before compression. */
export interface SourceInfo {
    size: number;
    /** Seconds */
    duration: number;
    width: number;
    height: number;
}
