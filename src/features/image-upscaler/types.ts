export type UpscaleModelId = 'photo' | 'anime' | 'faithful';
export type SizeChoice = '2x' | '4x' | 'width';
export type OutputFormat = 'image/png' | 'image/webp' | 'image/jpeg';
export type Device = 'webgpu' | 'wasm';

export interface UpscaleSettings {
    model: UpscaleModelId;
    size: SizeChoice;
    /** Target width in pixels when `size` is 'width'. */
    width: number;
    /** Noise cleanup for the Photo model, 0 to 1. */
    denoise: number;
    format: OutputFormat;
    /** For WebP and JPEG, 0 to 1. */
    quality: number;
}

export interface UpscaleJob {
    model: UpscaleModelId;
    /** Output width over input width, 1 to 4; or a target width in pixels, which wins when set. */
    scale: number;
    width?: number;
    denoise: number;
}

export type WorkerRequest =
    | {
          type: 'run';
          id: number;
          image: Blob;
          job: UpscaleJob;
          format: 'image/png' | 'image/webp' | 'raw';
          quality: number;
      }
    | { type: 'cancel'; id: number };

export type WorkerResponse =
    | { type: 'download'; id: number; loaded: number; total: number }
    | { type: 'device'; id: number; device: Device; note?: string }
    | { type: 'tiles'; id: number; done: number; total: number }
    | {
          type: 'done';
          id: number;
          width: number;
          height: number;
          device: Device;
          /** Encoded file, or raw RGBA when the page encodes it (JPEG). */
          blob?: Blob;
          pixels?: ArrayBuffer;
      }
    | { type: 'error'; id: number; message: string; cancelled?: boolean };
