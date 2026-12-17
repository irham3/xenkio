/**
 * Runs an inpainting model on one square picture, inside a worker. Shared by the object eraser and Extend Photo,
 * which use the same two models and the same downloads.
 */
import type { InferenceSession, Tensor } from 'onnxruntime-web';
import { ERASE_MODELS, MODEL_SIZE } from '../constants';
import type { EraseModelId } from '../types';

type Ort = typeof import('onnxruntime-web');

/** What a run reports while the model loads and works. */
export interface InpaintEvents {
    download: (loaded: number, total: number) => void;
    working: () => void;
}

let ortPromise: Promise<Ort> | null = null;
function loadOrt(): Promise<Ort> {
    ortPromise ??= import('onnxruntime-web').then((ort) => {
        // The same runtime files the other model tools use; the service worker keeps them for offline use.
        ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
        ort.env.logLevel = 'error';
        return ort;
    });
    return ortPromise;
}

async function download(model: EraseModelId, events: InpaintEvents): Promise<Uint8Array> {
    const { url, bytes: expected, label } = ERASE_MODELS[model];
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
            events.download(loaded, total);
        }
        const file = new Uint8Array(loaded);
        let offset = 0;
        for (const part of parts) {
            file.set(part, offset);
            offset += part.length;
        }
        return file;
    } catch (error) {
        throw new Error(`Could not load the ${label} model. Download it again and retry.`, {
            cause: error,
        });
    }
}

const sessions = new Map<EraseModelId, Promise<{ session: InferenceSession; device: 'webgpu' | 'wasm' }>>();

async function createSession(model: EraseModelId, events: InpaintEvents, gpu: boolean) {
    const [ort, file] = await Promise.all([loadOrt(), download(model, events)]);
    const create = (device: 'webgpu' | 'wasm') =>
        ort.InferenceSession.create(file.slice(), {
            executionProviders: [device],
            graphOptimizationLevel: 'all',
            // Node placement notes are harmless but print as console errors.
            logSeverityLevel: 3,
        }).then((session) => ({ session, device }));
    return gpu && 'gpu' in navigator ? create('webgpu').catch(() => create('wasm')) : create('wasm');
}

function sessionFor(model: EraseModelId, events: InpaintEvents) {
    let created = sessions.get(model);
    if (!created) {
        created = createSession(model, events, ERASE_MODELS[model].webgpu);
        sessions.set(model, created);
        // A failed download is tried again next time.
        created.catch(() => sessions.delete(model));
    }
    return created;
}

/**
 * Runs the model on a picture of MODEL_SIZE square and returns its RGBA output.
 * `image` is RGBA; `holes` has one byte per pixel, 1 where the model should paint.
 */
export async function inpaint(
    model: EraseModelId,
    image: Uint8Array | Uint8ClampedArray,
    holes: Uint8Array,
    events: InpaintEvents,
): Promise<Uint8ClampedArray<ArrayBuffer>> {
    const ort = await loadOrt();
    const { session, device } = await sessionFor(model, events);
    events.working();
    const count = MODEL_SIZE * MODEL_SIZE;
    const planes = [1, 3, MODEL_SIZE, MODEL_SIZE];
    const plane = [1, 1, MODEL_SIZE, MODEL_SIZE];
    const rgb = new Uint8Array(3 * count);
    for (let p = 0; p < count; p++) {
        for (let c = 0; c < 3; c++) rgb[c * count + p] = image[p * 4 + c];
    }
    // LaMa takes 0..1 floats with 1 marking the hole; MI-GAN takes bytes with 0 marking it. Both answer 0..255.
    const feeds: Record<string, Tensor> = {};
    if (model === 'best') {
        feeds.image = new ort.Tensor(
            'float32',
            Float32Array.from(rgb, (v) => v / 255),
            planes,
        );
        feeds.mask = new ort.Tensor(
            'float32',
            Float32Array.from(holes, (h) => (h ? 1 : 0)),
            plane,
        );
    } else {
        feeds.image = new ort.Tensor('uint8', rgb, planes);
        feeds.mask = new ort.Tensor(
            'uint8',
            holes.map((h) => (h ? 0 : 255)),
            plane,
        );
    }
    let output: Awaited<ReturnType<InferenceSession['run']>>;
    try {
        output = await session.run(feeds);
    } catch (error) {
        if (device !== 'webgpu') throw error;
        // The graphics card failed; the processor does the same work.
        await session.release();
        sessions.set(model, createSession(model, events, false));
        return inpaint(model, image, holes, events);
    }
    const data = output[session.outputNames[0]].data;
    const result = new Uint8ClampedArray(count * 4);
    for (let p = 0; p < count; p++) {
        for (let c = 0; c < 3; c++) result[p * 4 + c] = data[c * count + p];
        result[p * 4 + 3] = 255;
    }
    return result;
}

/** The message a worker sends back when a run fails, kept short and actionable. */
export function failureMessage(error: unknown, fallback: string) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.startsWith('Could not load')) return message;
    return error instanceof RangeError || /memory|allocat/i.test(message) ? 'The browser ran out of memory.' : fallback;
}
