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

export type EngineStatus = 'loading' | 'ready' | 'error';

export type LoadingStrategy = 'preload' | 'lazy';

export interface MicropipInterface {
    install: (pkg: string | string[]) => Promise<void>;
    add_mock_package: (name: string, version: string) => void;
}

export interface PyodideInterface {
    loadPackage: (names: string) => Promise<void>;
    pyimport: (name: 'micropip') => MicropipInterface;
    runPython: (code: string) => unknown;
    FS: {
        writeFile: (path: string, data: Uint8Array) => void;
        unlink: (path: string) => void;
    };
    globals: {
        set: (name: string, value: string) => void;
    };
}
