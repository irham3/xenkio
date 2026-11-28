// onnxruntime-web ships its typings as an ambient file that its package.json "exports" does not
// expose, so TypeScript cannot find them. This declares only the surface this feature uses.
declare module 'onnxruntime-web' {
    export class Tensor {
        constructor(type: 'float32', data: Float32Array, dims: readonly number[]);
        readonly data: Float32Array;
    }

    export interface InferenceSession {
        readonly inputNames: readonly string[];
        run(feeds: Record<string, Tensor>): Promise<Record<string, Tensor>>;
    }

    export const InferenceSession: {
        create(uri: string, options?: { executionProviders?: string[] }): Promise<InferenceSession>;
    };

    export const env: {
        versions: { web: string };
        wasm: { wasmPaths?: string };
    };
}
