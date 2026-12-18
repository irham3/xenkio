export type ColorModelId = 'tiny' | 'paper' | 'artistic';
export type Device = 'webgpu' | 'wasm';

export type WorkerRequest =
    /** `picture` changes when another picture is opened; runs of the same picture keep each model's colours. */
    | { type: 'run'; id: number; image: Blob; picture: number; model: ColorModelId; strength: number }
    /** Mixes one model's colours for the current picture again at another strength, without running it. */
    | { type: 'tint'; id: number; model: ColorModelId; strength: number }
    | { type: 'cancel'; id: number };

export type WorkerResponse =
    | { type: 'download'; id: number; loaded: number; total: number }
    | { type: 'device'; id: number; device: Device; note?: string }
    | { type: 'done'; id: number; width: number; height: number; device: Device; pixels: ArrayBuffer }
    | { type: 'error'; id: number; message: string; cancelled?: boolean };
