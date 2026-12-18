// The newer runtime: on the older one this model runs at half the speed.
import * as ort from 'onnxruntime-web-next/webgpu';
import { COLOR_MODELS, MAX_PIXELS, MODEL_SIDE } from '../constants';
import type { ColorModelId, Device, WorkerRequest, WorkerResponse } from '../types';
import { addColour, faintLimits, greyInput, type Colours } from './lab';

// Minimal WebGPU surface; the project does not ship @webgpu/types.
interface GpuNavigator {
    gpu?: { requestAdapter(): Promise<object | null> };
}

class Cancelled extends Error {
    constructor() {
        super('Cancelled');
    }
}

class DownloadFailed extends Error {}

const post = (message: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

// The runtime files the download catalogue saved; the service worker keeps them for offline use.
ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
ort.env.logLevel = 'error';

let gpuPromise: Promise<boolean> | null = null;
function hasWebGpu(): Promise<boolean> {
    gpuPromise ??= (async () => {
        const nav: WorkerNavigator & GpuNavigator = navigator;
        try {
            return Boolean(await nav.gpu?.requestAdapter());
        } catch {
            return false;
        }
    })();
    return gpuPromise;
}

const cancelled = new Set<number>();
const downloads = new Map<number, AbortController>();
const modelFiles = new Map<ColorModelId, Promise<Uint8Array>>();
const sessions = new Map<string, Promise<ort.InferenceSession>>();

async function download(model: ColorModelId, id: number): Promise<Uint8Array> {
    const { url, bytes: expected, label } = COLOR_MODELS[model];
    const controller = new AbortController();
    downloads.set(id, controller);
    try {
        const response = await fetch(url, { signal: controller.signal });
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
        if (controller.signal.aborted) throw new Cancelled();
        throw new DownloadFailed(`Could not load the ${label} model. Download it again and retry.`, { cause: error });
    } finally {
        downloads.delete(id);
    }
}

function modelFile(model: ColorModelId, id: number): Promise<Uint8Array> {
    let file = modelFiles.get(model);
    if (!file) {
        file = download(model, id);
        modelFiles.set(model, file);
        // A failed or cancelled download is tried again next time.
        file.catch(() => modelFiles.delete(model));
    }
    return file;
}

function session(model: ColorModelId, device: Device, id: number): Promise<ort.InferenceSession> {
    const key = `${model}:${device}`;
    let created = sessions.get(key);
    if (!created) {
        created = modelFile(model, id).then((file) =>
            // A copy, so a later session for the other device still has the bytes.
            ort.InferenceSession.create(file.slice(), {
                executionProviders: [device],
                graphOptimizationLevel: 'all',
                // Node placement notes are harmless but print as console errors.
                logSeverityLevel: 3,
            }),
        );
        sessions.set(key, created);
        created.catch(() => sessions.delete(key));
    }
    return created;
}

interface Picture {
    pixels: Uint8ClampedArray;
    width: number;
    height: number;
    /** RGBA scaled to the model's square. */
    small: Uint8ClampedArray;
}

function drawn(bitmap: ImageBitmap, width: number, height: number) {
    const context = new OffscreenCanvas(width, height).getContext('2d');
    if (!context) throw new Error('This browser cannot draw images in the background. Try Chrome, Edge or Firefox.');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, width, height);
    return context.getImageData(0, 0, width, height).data;
}

async function readPixels(image: Blob): Promise<Picture> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(image);
    } catch {
        throw new Error('This file could not be opened as an image. Try a PNG, JPEG or WebP file.');
    }
    try {
        const { width, height } = bitmap;
        if (width * height > MAX_PIXELS) {
            throw new Error(`This picture is ${Math.round((width * height) / 1e6)} MP. Shrink it below 40 MP first.`);
        }
        return { pixels: drawn(bitmap, width, height), width, height, small: drawn(bitmap, MODEL_SIDE, MODEL_SIDE) };
    } finally {
        bitmap.close();
    }
}

async function guessOn(device: Device, picture: Picture, model: ColorModelId, id: number): Promise<Colours> {
    const created = await session(model, device, id);
    const input = new ort.Tensor('float32', greyInput(picture.small), [1, 3, MODEL_SIDE, MODEL_SIDE]);
    const output = await created.run({ [created.inputNames[0]]: input });
    return {
        ab: output[created.outputNames[0]].data as Float32Array,
        faint: faintLimits(picture.small, MODEL_SIDE, COLOR_MODELS[model].taming.faint),
        taming: COLOR_MODELS[model].taming,
        side: MODEL_SIDE,
    };
}

const isStop = (error: unknown) => error instanceof Cancelled || error instanceof DownloadFailed;

/** WebGPU first; on a GPU failure the processor, which is slower but has the memory. */
async function guessAnywhere(picture: Picture, model: ColorModelId, id: number) {
    if (await hasWebGpu()) {
        post({ type: 'device', id, device: 'webgpu' });
        try {
            return { colours: await guessOn('webgpu', picture, model, id), device: 'webgpu' as const };
        } catch (error) {
            if (isStop(error)) throw error;
            post({
                type: 'device',
                id,
                device: 'wasm',
                note: 'The graphics card could not do it, so the processor does the work. It is slower.',
            });
            const failed = sessions.get(`${model}:webgpu`);
            sessions.delete(`${model}:webgpu`);
            // The graphics memory is handed back before the processor starts.
            await failed?.then((created) => created.release()).catch(() => undefined);
        }
    } else {
        post({
            type: 'device',
            id,
            device: 'wasm',
            note: 'WebGPU is not available in this browser, so the processor does the work. It is slower.',
        });
    }
    return { colours: await guessOn('wasm', picture, model, id), device: 'wasm' as const };
}

/** The current picture and each model's colours for it, so a new strength or version needs no model run. */
let current: {
    key: number;
    picture: Picture;
    guesses: Map<ColorModelId, { colours: Colours; device: Device }>;
} | null = null;

function finish(id: number, model: ColorModelId, strength: number) {
    const guess = current?.guesses.get(model);
    if (!current || !guess) throw new Error('Add colour to a picture first.');
    const { picture } = current;
    const { colours, device } = guess;
    const pixels = addColour(picture.pixels, picture.width, picture.height, colours, strength);
    const { width, height } = picture;
    post({ type: 'done', id, width, height, device, pixels: pixels.buffer }, [pixels.buffer]);
}

async function run(request: Exclude<WorkerRequest, { type: 'cancel' }>) {
    const { id } = request;
    try {
        if (cancelled.has(id)) throw new Cancelled();
        if (request.type === 'run') {
            if (current?.key !== request.picture) {
                current = null;
                current = { key: request.picture, picture: await readPixels(request.image), guesses: new Map() };
            }
            const { picture, guesses } = current;
            guesses.delete(request.model);
            const { colours, device } = await guessAnywhere(picture, request.model, id).catch((error: unknown) => {
                if (isStop(error)) throw error;
                const memory = error instanceof RangeError || /memory|allocat/i.test(String(error));
                throw new Error(
                    memory
                        ? 'Ran out of memory. Close other tabs, or shrink the picture, then try again.'
                        : 'Adding colour failed in this browser. Try the Quick model.',
                    { cause: error },
                );
            });
            if (cancelled.has(id)) throw new Cancelled();
            guesses.set(request.model, { colours, device });
        }
        finish(id, request.model, request.strength);
    } catch (error) {
        post({
            type: 'error',
            id,
            cancelled: error instanceof Cancelled,
            message: error instanceof Error ? error.message : 'Colour could not be added to this picture.',
        });
    } finally {
        cancelled.delete(id);
    }
}

// One request at a time: a second model run would compete for the same GPU memory.
let queue: Promise<void> = Promise.resolve();

self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
    if (data.type === 'cancel') {
        cancelled.add(data.id);
        downloads.get(data.id)?.abort();
        return;
    }
    queue = queue.then(() => run(data));
};
