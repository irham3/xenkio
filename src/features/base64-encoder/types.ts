export type Base64Mode = 'encode' | 'decode';

export interface Base64Options {
    mode: Base64Mode;
    input: string;
    urlSafe: boolean;
}

export interface Base64Result {
    output: string;
    mode: Base64Mode;
    inputLength: number;
    outputLength: number;
    /** Decoded bytes, for downloading. */
    file?: { bytes: Uint8Array<ArrayBuffer>; mimeType: string };
    /** The complete Base64 text of an encoded file, when `output` is only a preview of it. */
    fullOutput?: Blob;
    error?: string;
}
