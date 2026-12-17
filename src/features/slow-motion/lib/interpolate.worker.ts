import type { InferenceSession, Tensor } from 'onnxruntime-web';
import { MODELS } from '../constants';
import type { Backend, ModelId, WorkerRequest, WorkerResponse } from '../types';
import { fromPlanar, isSceneCut, padTo32, toPlanar } from './frames';

type Ort = typeof import('onnxruntime-web');

const post = (message: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

let ortPromise: Promise<Ort> | null = null;
function loadOrt() {
    ortPromise ??= import('onnxruntime-web').then((ort) => {
        // The same runtime files the other model tools use; the service worker keeps them for offline use.
        ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
        ort.env.logLevel = 'error';
        return ort;
    });
    return ortPromise;
}

async function download(model: ModelId): Promise<Uint8Array> {
    const { url, bytes: expected, label } = MODELS[model];
    try {
        const response = await fetch(url);
        if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
        const total = Number(response.headers.get('content-length')) || expected;
        const reader = response.body.getReader();
        const parts: Uint8Array[] = [];
        let loaded = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            parts.push(value);
            loaded += value.length;
            post({ type: 'download', loaded, total });
        }
        const file = new Uint8Array(loaded);
        let offset = 0;
        for (const part of parts) {
            file.set(part, offset);
            offset += part.length;
        }
        return file;
    } catch (error) {
        throw new Error(`Could not load the ${label} model. Download it again and retry.`, { cause: error });
    }
}

interface Loaded {
    session: InferenceSession;
    backend: Backend;
}

let file: Uint8Array | null = null;
let loaded: Loaded | null = null;

async function createSession(bytes: Uint8Array, backend: Backend): Promise<Loaded> {
    const ort = await loadOrt();
    const create = (device: 'webgpu' | 'wasm') =>
        ort.InferenceSession.create(bytes.slice(), {
            executionProviders: [device],
            graphOptimizationLevel: 'all',
            // Node placement notes are harmless but print as console errors.
            logSeverityLevel: 3,
        });
    if (backend === 'gpu' && 'gpu' in navigator) {
        try {
            return { session: await create('webgpu'), backend: 'gpu' };
        } catch {
            // Falls through to the processor.
        }
    }
    return { session: await create('wasm'), backend: 'cpu' };
}

async function init(model: ModelId, backend: Backend) {
    file = await download(model);
    loaded = await createSession(file, backend);
    post({ type: 'ready', backend: loaded.backend });
}

async function run(ort: Ort, session: InferenceSession, img0: Tensor, img1: Tensor, t: number) {
    const feeds: Record<string, Tensor> = { img0, img1, timestep: new ort.Tensor('float32', Float32Array.of(t), [1]) };
    // The lite model also takes the flow scale; 1 is the full-size flow.
    if (session.inputNames.includes('scale')) feeds.scale = new ort.Tensor('float32', Float32Array.of(1), [1]);
    const output = await session.run(feeds);
    return output[session.outputNames[0]].data as Float32Array;
}

async function interpolate(request: Extract<WorkerRequest, { type: 'pair' }>) {
    const ort = await loadOrt();
    const { width, height, times } = request;
    const a = new Uint8ClampedArray(request.a);
    const b = new Uint8ClampedArray(request.b);
    const cut = isSceneCut(a, b);
    // Across a cut there is nothing between the frames to find: the first shot is held instead.
    if (cut) {
        const frames = times.map(() => request.a.slice(0));
        post({ type: 'pair', id: request.id, frames, cut }, frames);
        return;
    }
    const padWidth = padTo32(width);
    const padHeight = padTo32(height);
    const dims = [1, 3, padHeight, padWidth];
    const img0 = new ort.Tensor('float32', toPlanar(a, width, height, padWidth, padHeight), dims);
    const img1 = new ort.Tensor('float32', toPlanar(b, width, height, padWidth, padHeight), dims);
    const frames: ArrayBuffer[] = [];
    for (const t of times) {
        if (!loaded) throw new Error('The model is not loaded.');
        let planar: Float32Array;
        try {
            planar = await run(ort, loaded.session, img0, img1, t);
        } catch (error) {
            if (loaded.backend !== 'gpu' || !file) throw error;
            // The graphics card failed; the processor does the same work.
            await loaded.session.release();
            loaded = await createSession(file, 'cpu');
            post({ type: 'ready', backend: loaded.backend });
            planar = await run(ort, loaded.session, img0, img1, t);
        }
        frames.push(fromPlanar(planar, padWidth, padHeight, width, height).buffer);
    }
    post({ type: 'pair', id: request.id, frames, cut }, frames);
}

self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
    const work = data.type === 'init' ? init(data.model, data.backend) : interpolate(data);
    work.catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        const memory = error instanceof RangeError || /memory|allocat/i.test(message);
        post({
            type: 'error',
            message: message.startsWith('Could not load')
                ? message
                : memory
                  ? 'The browser ran out of memory. Try a shorter range.'
                  : 'The model stopped. Close other tabs and try again.',
        });
    });
};
