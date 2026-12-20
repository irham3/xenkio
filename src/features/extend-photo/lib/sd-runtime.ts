import type { InferenceSession, Tensor } from 'onnxruntime-web';
import { readModel } from '@/lib/downloads/parts';

/**
 * The parts of running Stable Diffusion that Extend Photo's Best model and Sketch to Image share: the runtime,
 * the WebGPU check and the sessions. Runs inside a worker.
 */

export type Ort = typeof import('onnxruntime-web');

// Minimal WebGPU surface; the project does not ship @webgpu/types.
interface GpuNavigator {
    gpu?: { requestAdapter(): Promise<object | null> };
}

// These models need the older runtime: on 1.31 the inpainting UNet's WebGPU first layer ignores every input
// channel past the fourth, so the mask and the picture never reach the model and it draws noise.
let ortPromise: Promise<Ort> | null = null;
export function loadOrt(): Promise<Ort> {
    ortPromise ??= import('onnxruntime-web').then((ort) => {
        ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
        ort.env.logLevel = 'error';
        return ort;
    });
    return ortPromise;
}

/** Throws a readable message when this browser has no WebGPU adapter. */
export async function requireWebGpu(message: string) {
    const nav: WorkerNavigator & GpuNavigator = navigator;
    if (!(await nav.gpu?.requestAdapter().catch(() => null))) throw new Error(message);
}

/** Reads a model back from its saved parts when it is too large to be kept as one file. */
export const gpuSession = async (ort: Ort, { url, bytes }: { url: string; bytes: number }): Promise<InferenceSession> =>
    ort.InferenceSession.create(await readModel(url, bytes), {
        executionProviders: ['webgpu'],
        graphOptimizationLevel: 'all',
        logSeverityLevel: 3,
    });

export const floats = (tensor: Tensor) => {
    const { data } = tensor;
    if (data instanceof Float32Array) return data;
    throw new Error('The model answered in an unexpected format.');
};

/** A worker error as the line the page shows. */
export const workerMessage = (error: unknown, fallback: string, lighterOption: string) => {
    const message = error instanceof Error ? error.message : typeof error === 'string' ? error : fallback;
    return /memory|allocate|bad_alloc/i.test(message)
        ? `The graphics card ran out of memory. Close other tabs${lighterOption}.`
        : message;
};
