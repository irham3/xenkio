// onnxruntime-web ships its typings as an ambient file that its package.json "exports" does not
// expose, so TypeScript cannot find them. This declares only the surface the app uses
// (Face Anonymizer, Image Upscaler, Object Eraser and Music Remover).
declare module 'onnxruntime-web' {
    export class Tensor {
        constructor(type: 'float32', data: Float32Array, dims: readonly number[]);
        constructor(type: 'uint8', data: Uint8Array, dims: readonly number[]);
        constructor(type: 'int32', data: Int32Array, dims: readonly number[]);
        constructor(type: 'int64', data: BigInt64Array, dims: readonly number[]);
        /** Float32 for every model here except the eraser's MI-GAN, which answers in bytes. */
        readonly data: Float32Array;
        readonly dims: readonly number[];
        dispose(): void;
    }

    export interface InferenceSession {
        readonly inputNames: readonly string[];
        readonly outputNames: readonly string[];
        run(feeds: Record<string, Tensor>): Promise<Record<string, Tensor>>;
        release(): Promise<void>;
    }

    export interface SessionOptions {
        executionProviders?: string[];
        graphOptimizationLevel?: 'disabled' | 'basic' | 'extended' | 'all';
        /** 0 verbose to 4 fatal. */
        logSeverityLevel?: 0 | 1 | 2 | 3 | 4;
        /** Weights the graph keeps in separate files, matched by file name. */
        externalData?: { path: string; data: Uint8Array }[];
    }

    export const InferenceSession: {
        create(model: string | Uint8Array, options?: SessionOptions): Promise<InferenceSession>;
    };

    export const env: {
        versions: { web: string };
        logLevel?: 'verbose' | 'info' | 'warning' | 'error' | 'fatal';
        wasm: { wasmPaths?: string; numThreads?: number };
    };
}

// The Music Remover's newer runtime, installed under an alias. Same surface.
declare module 'onnxruntime-web-next/webgpu' {
    export { env, InferenceSession, Tensor } from 'onnxruntime-web';
}
