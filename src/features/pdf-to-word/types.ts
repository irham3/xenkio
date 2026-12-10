export interface PdfFile {
    file: File;
    name: string;
    size: number;
    pageCount: number;
    arrayBuffer: ArrayBuffer;
}

export interface ConversionResult {
    blob: Blob;
    fileName: string;
    pageCount: number;
    /** Pages without a text layer that were left unread because OCR was off. */
    unreadScannedPages: number;
    /** Exact layout only: pages that hold nothing but a picture, so there is no text to edit. */
    picturePages: number;
}

/** `layout` keeps lines, shapes and pictures in place; `flow` rebuilds editable paragraphs and tables. */
export type ConversionMode = 'layout' | 'flow';

export type ConversionStatus = 'loading' | 'ready' | 'processing' | 'completed' | 'error';

export interface MicropipInterface {
    install: {
        (pkg: string[]): Promise<void>;
        /** Python keyword arguments: a plain second argument would be read positionally. */
        callKwargs: (pkg: string[], kwargs: { deps: boolean }) => Promise<void>;
    };
}

export interface PyodideInterface {
    loadPackage: (names: string[]) => Promise<void>;
    pyimport: (name: 'micropip') => MicropipInterface;
    runPython: (code: string) => unknown;
    runPythonAsync: (code: string) => Promise<unknown>;
    FS: {
        writeFile: (path: string, data: Uint8Array) => void;
        readFile: (path: string) => Uint8Array<ArrayBuffer>;
        unlink: (path: string) => void;
    };
    globals: {
        set: (name: string, value: string) => void;
    };
}
