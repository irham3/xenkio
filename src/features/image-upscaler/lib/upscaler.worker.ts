import type { InferenceSession, Tensor } from 'onnxruntime-web';
import { MODEL_SCALE, SMALL_TILE_WINDOW, TILE_BLEND, TILE_MARGIN, TILE_WINDOW, UPSCALE_MODELS } from '../constants';
import type { Device, UpscaleJob, UpscaleModelId, WorkerRequest, WorkerResponse } from '../types';
import { outputSizeProblem } from './limits';
import { outputSize } from './tiles';
import { upscalePixels, type TileOptions } from './upscale';

type Ort = typeof import('onnxruntime-web');

// Minimal WebGPU surface; the project does not ship @webgpu/types.
interface GpuNavigator {
    gpu?: { requestAdapter(): Promise<object | null> };
}

class Cancelled extends Error {
    constructor() {
        super('Cancelled');
    }
}

const post = (message: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

let ortPromise: Promise<Ort> | null = null;
function loadOrt(): Promise<Ort> {
    ortPromise ??= import('onnxruntime-web').then((ort) => {
        // The same runtime files Face Anonymizer uses; the service worker keeps them for offline use.
        ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
        ort.env.logLevel = 'error';
        return ort;
    });
    return ortPromise;
}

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
const modelFiles = new Map<UpscaleModelId, Promise<Uint8Array>>();
const sessions = new Map<string, Promise<InferenceSession>>();

async function download(model: UpscaleModelId, id: number): Promise<Uint8Array> {
    const { url, bytes: expected } = UPSCALE_MODELS[model];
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
        throw new Error(
            `Could not download the ${UPSCALE_MODELS[model].label} model. Check your connection and try again.`,
            { cause: error },
        );
    } finally {
        downloads.delete(id);
    }
}

function modelFile(model: UpscaleModelId, id: number): Promise<Uint8Array> {
    let file = modelFiles.get(model);
    if (!file) {
        file = download(model, id);
        modelFiles.set(model, file);
        // A failed or cancelled download is tried again next time.
        file.catch(() => modelFiles.delete(model));
    }
    return file;
}

function session(model: UpscaleModelId, device: Device, id: number): Promise<InferenceSession> {
    const key = `${model}:${device}`;
    let created = sessions.get(key);
    if (!created) {
        created = Promise.all([loadOrt(), modelFile(model, id)]).then(([ort, file]) =>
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
}

async function readPixels(image: Blob, job: UpscaleJob): Promise<Picture> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(image);
    } catch {
        throw new Error('This file could not be opened as an image. Try a PNG, JPEG or WebP file.');
    }
    const { width, height } = bitmap;
    // Checked before any work, so a picture the browser cannot save fails now and not minutes later.
    const problem = outputSizeProblem(outputSize(width, height, scaleFor(job, width)));
    if (problem) {
        bitmap.close();
        throw new Error(problem);
    }
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot draw images in the background. Try Chrome, Edge or Firefox.');
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return { pixels: context.getImageData(0, 0, width, height).data, width, height };
}

async function upscaleOn(device: Device, window: number, input: Picture, job: UpscaleJob, id: number) {
    const ort = await loadOrt();
    const model = await session(job.model, device, id);
    const { fixedWindow, denoise } = UPSCALE_MODELS[job.model];
    const options: TileOptions = {
        window: fixedWindow ?? window,
        fixed: Boolean(fixedWindow),
        margin: TILE_MARGIN,
        blend: TILE_BLEND,
        modelScale: MODEL_SCALE,
    };
    const strength = denoise ? new ort.Tensor('float32', Float32Array.of(job.denoise), [1]) : null;
    return upscalePixels(
        { ...input, scale: scaleFor(job, input.width) },
        options,
        async (data, w, h) => {
            const feeds: Record<string, Tensor> = {
                [model.inputNames[0]]: new ort.Tensor('float32', data, [1, 3, h, w]),
            };
            if (strength) feeds[model.inputNames[1]] = strength;
            const output = await model.run(feeds);
            return output[model.outputNames[0]].data;
        },
        {
            onTile: (done, total) => post({ type: 'tiles', id, done, total }),
            checkCancel: () => {
                if (cancelled.has(id)) throw new Cancelled();
            },
        },
    );
}

/** WebGPU first; on a GPU failure smaller tiles, then the processor. */
async function upscaleAnywhere(input: Picture, job: UpscaleJob, id: number) {
    const gpu = await hasWebGpu();
    if (!gpu) {
        post({
            type: 'device',
            id,
            device: 'wasm',
            note: 'WebGPU is not available in this browser, so the processor does the work. It is slower.',
        });
        return { ...(await upscaleOn('wasm', TILE_WINDOW, input, job, id)), device: 'wasm' as const };
    }
    post({ type: 'device', id, device: 'webgpu' });
    const windows = UPSCALE_MODELS[job.model].fixedWindow ? [TILE_WINDOW] : [TILE_WINDOW, SMALL_TILE_WINDOW];
    for (const window of windows) {
        try {
            return { ...(await upscaleOn('webgpu', window, input, job, id)), device: 'webgpu' as const };
        } catch (error) {
            if (
                error instanceof Cancelled ||
                (error instanceof Error && error.message.startsWith('Could not download'))
            )
                throw error;
            post({ type: 'tiles', id, done: 0, total: 1 });
        }
    }
    post({
        type: 'device',
        id,
        device: 'wasm',
        note: 'The graphics card ran out of memory, so the processor does the work. It is slower.',
    });
    const exhausted = sessions.get(`${job.model}:webgpu`);
    sessions.delete(`${job.model}:webgpu`);
    // The graphics memory is handed back before the processor starts on the same picture.
    await exhausted?.then((model) => model.release()).catch(() => undefined);
    return { ...(await upscaleOn('wasm', TILE_WINDOW, input, job, id)), device: 'wasm' as const };
}

async function run(request: Extract<WorkerRequest, { type: 'run' }>) {
    const { id, image, job, format, quality } = request;
    try {
        if (cancelled.has(id)) throw new Cancelled();
        const input = await readPixels(image, job);
        const result = await upscaleAnywhere(input, job, id).catch((error: unknown) => {
            if (
                error instanceof Cancelled ||
                (error instanceof Error && error.message.startsWith('Could not download'))
            ) {
                throw error;
            }
            const memory = error instanceof RangeError || /memory|allocat/i.test(String(error));
            throw new Error(
                memory
                    ? 'Ran out of memory. Choose 2× or a smaller width, or close other tabs, then try again.'
                    : 'Upscaling failed in this browser. Try the Photo model, or a smaller size.',
                { cause: error },
            );
        });
        if (cancelled.has(id)) throw new Cancelled();
        const { data, width, height, device } = result;
        if (format === 'raw') {
            flattenOnWhite(data);
            post({ type: 'done', id, width, height, device, pixels: data.buffer }, [data.buffer]);
            return;
        }
        const canvas = new OffscreenCanvas(width, height);
        const context = canvas.getContext('2d');
        if (!context) throw new Error('This browser cannot save images in the background. Try JPEG output.');
        context.putImageData(new ImageData(data, width, height), 0, 0);
        const blob = await canvas.convertToBlob({ type: format, quality });
        post({ type: 'done', id, width, height, device, blob });
    } catch (error) {
        post({
            type: 'error',
            id,
            cancelled: error instanceof Cancelled,
            message: error instanceof Error ? error.message : 'This image could not be upscaled.',
        });
    } finally {
        cancelled.delete(id);
    }
}

/** A target width becomes a scale between 1 (same size, cleaned up) and the model's 4. */
const scaleFor = (job: UpscaleJob, width: number) =>
    job.width ? Math.min(MODEL_SCALE, Math.max(1, job.width / width)) : job.scale;

/** JPEG has no transparency: see-through pixels are laid on white, as other tools here do. */
function flattenOnWhite(data: Uint8ClampedArray) {
    for (let i = 0; i < data.length; i += 4) {
        const alpha = data[i + 3] / 255;
        if (alpha === 1) continue;
        for (let c = 0; c < 3; c++) data[i + c] = data[i + c] * alpha + 255 * (1 - alpha);
        data[i + 3] = 255;
    }
}

// One image at a time: a second session run would compete for the same GPU memory.
let queue: Promise<void> = Promise.resolve();

self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
    if (data.type === 'cancel') {
        cancelled.add(data.id);
        downloads.get(data.id)?.abort();
        return;
    }
    queue = queue.then(() => run(data));
};
