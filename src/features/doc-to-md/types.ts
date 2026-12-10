export interface DocFile {
    file: File;
    name: string;
    size: number;
}

export type FileStatus = 'pending' | 'converting' | 'success' | 'error';

export interface DocFileState extends DocFile {
    id: string;
    status: FileStatus;
    markdown?: string;
    error?: string;
}

export type EngineStatus = 'missing' | 'loading' | 'ready' | 'error';

export type LoadingStrategy = 'preload' | 'lazy';

export interface MicropipInterface {
    install: {
        /** Python keyword arguments: a plain second argument would be read positionally. */
        callKwargs: (pkg: string[], kwargs: { deps: boolean }) => Promise<void>;
    };
    add_mock_package: (name: string, version: string) => void;
}

export interface PyodideInterface {
    loadPackage: (names: string[]) => Promise<void>;
    pyimport: (name: 'micropip') => MicropipInterface;
    runPython: (code: string) => unknown;
    FS: {
        open: (path: string, flags: string) => object;
        write: (stream: object, data: Uint8Array, offset: number, length: number) => number;
        close: (stream: object) => void;
        unlink: (path: string) => void;
    };
    globals: {
        set: (name: string, value: string) => void;
    };
}
