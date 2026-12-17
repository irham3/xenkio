export type FixId = 'denoise' | 'deblur';
export type Device = 'webgpu' | 'wasm';

export type WorkerRequest = { type: 'run'; id: number; image: Blob; fixes: FixId[] } | { type: 'cancel'; id: number };

export type WorkerResponse =
    | { type: 'download'; id: number; loaded: number; total: number }
    | { type: 'device'; id: number; device: Device; note?: string }
    /** `fix` is the one being applied, `done` its share of tiles finished, 0 to 1. */
    | { type: 'progress'; id: number; fix: FixId; done: number }
    | { type: 'done'; id: number; width: number; height: number; device: Device; pixels: ArrayBuffer }
    | { type: 'error'; id: number; message: string; cancelled?: boolean };
