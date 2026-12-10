import type { InferenceSession, Tensor } from 'onnxruntime-web';
import { ERASE_MODELS, MODEL_SIZE } from '../constants';
import type { EraseModelId, WorkerRequest, WorkerResponse } from '../types';
import { composite, featherAlpha, featherRadius } from './region';

type Ort = typeof import('onnxruntime-web');
type Run = Extract<WorkerRequest, { type: 'run' }>;

const post = (message: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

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

async function download(model: EraseModelId, id: number): Promise<Uint8Array> {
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
            post({ type: 'download', id, loaded, total });
        }
        const file = new Uint8Array(loaded);
        let offset = 0;
        for (const part of parts) {
            file.set(part, offset);
            offset += part.length;
        }
        return file;
    } catch (error) {
        throw new Error(`Could not download the ${label} model. Check your connection and try again.`, {
            cause: error,
        });
    }
}

const sessions = new Map<EraseModelId, Promise<{ session: InferenceSession; device: 'webgpu' | 'wasm' }>>();

async function createSession(model: EraseModelId, id: number, gpu: boolean) {
    const [ort, file] = await Promise.all([loadOrt(), download(model, id)]);
    const create = (device: 'webgpu' | 'wasm') =>
        ort.InferenceSession.create(file.slice(), {
            executionProviders: [device],
            graphOptimizationLevel: 'all',
            // Node placement notes are harmless but print as console errors.
            logSeverityLevel: 3,
        }).then((session) => ({ session, device }));
    return gpu && 'gpu' in navigator ? create('webgpu').catch(() => create('wasm')) : create('wasm');
}

function sessionFor(model: EraseModelId, id: number) {
    let created = sessions.get(model);
    if (!created) {
        created = createSession(model, id, ERASE_MODELS[model].webgpu);
        sessions.set(model, created);
        // A failed download is tried again next time.
        created.catch(() => sessions.delete(model));
    }
    return created;
}

function canvas2d(width: number, height: number) {
    const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser cannot draw images in the background. Try Chrome, Edge or Firefox.');
    return context;
}

/** Draws the pixels scaled to another size, which is how crops are brought to and from the model size. */
function resize(image: ImageData, width: number, height: number): ImageData {
    const source = canvas2d(image.width, image.height);
    source.putImageData(image, 0, 0);
    const target = canvas2d(width, height);
    target.imageSmoothingQuality = 'high';
    target.drawImage(source.canvas, 0, 0, width, height);
    return target.getImageData(0, 0, width, height);
}

/** The marked area as an opaque black and white picture, so scaling it down keeps thin marks. */
function maskImage(alpha: Uint8Array, allPaint: Uint8Array, width: number, height: number): ImageData {
    const mask = new ImageData(width, height);
    for (let p = 0; p < alpha.length; p++) {
        const value = alpha[p] > 0 || allPaint[p] ? 255 : 0;
        mask.data.set([value, value, value, 255], p * 4);
    }
    return mask;
}

/** Runs the model on a square picture and returns its RGBA output. */
async function inpaint(model: EraseModelId, id: number, image: ImageData, mask: ImageData): Promise<ImageData> {
    const ort = await loadOrt();
    const { session, device } = await sessionFor(model, id);
    post({ type: 'working', id });
    const count = MODEL_SIZE * MODEL_SIZE;
    const planes = [1, 3, MODEL_SIZE, MODEL_SIZE];
    const plane = [1, 1, MODEL_SIZE, MODEL_SIZE];
    const rgb = new Uint8Array(3 * count);
    const holes = new Uint8Array(count);
    for (let p = 0; p < count; p++) {
        for (let c = 0; c < 3; c++) rgb[c * count + p] = image.data[p * 4 + c];
        holes[p] = mask.data[p * 4] > 0 ? 1 : 0;
    }
    // LaMa takes 0..1 floats with 1 marking the hole; MI-GAN takes bytes with 0 marking it. Both answer 0..255.
    const feeds: Record<string, Tensor> = {};
    if (model === 'best') {
        feeds.image = new ort.Tensor(
            'float32',
            Float32Array.from(rgb, (v) => v / 255),
            planes,
        );
        feeds.mask = new ort.Tensor('float32', Float32Array.from(holes), plane);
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
        sessions.set(model, createSession(model, id, false));
        return inpaint(model, id, image, mask);
    }
    const data = output[session.outputNames[0]].data;
    const result = new ImageData(MODEL_SIZE, MODEL_SIZE);
    for (let p = 0; p < count; p++) {
        for (let c = 0; c < 3; c++) result.data[p * 4 + c] = data[c * count + p];
        result.data[p * 4 + 3] = 255;
    }
    return result;
}

async function run({ id, model, width, height, pixels, paint, allPaint }: Run) {
    const crop = new ImageData(new Uint8ClampedArray(pixels), width, height);
    const alpha = featherAlpha(new Uint8Array(paint), width, height, featherRadius(width, height));
    // The model sees the crop on white where it is see-through, and the transparency is kept after.
    const seen = new ImageData(new Uint8ClampedArray(crop.data), width, height);
    for (let i = 0; i < seen.data.length; i += 4) {
        const a = seen.data[i + 3] / 255;
        if (a === 1) continue;
        for (let c = 0; c < 3; c++) seen.data[i + c] = seen.data[i + c] * a + 255 * (1 - a);
        seen.data[i + 3] = 255;
    }
    const mask = maskImage(alpha, new Uint8Array(allPaint), width, height);
    const small = resize(mask, MODEL_SIZE, MODEL_SIZE);
    const output = await inpaint(model, id, resize(seen, MODEL_SIZE, MODEL_SIZE), small);
    composite(crop.data, resize(output, width, height).data, alpha);
    post({ type: 'done', id, pixels: crop.data.buffer }, [crop.data.buffer]);
}

self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
    run(data).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        const memory = error instanceof RangeError || /memory|allocat/i.test(message);
        post({
            type: 'error',
            id: data.id,
            message: message.startsWith('Could not download')
                ? message
                : memory
                  ? 'Ran out of memory. Try the Quick model, or close other tabs and try again.'
                  : 'Erasing failed in this browser. Try the other model.',
        });
    });
};
