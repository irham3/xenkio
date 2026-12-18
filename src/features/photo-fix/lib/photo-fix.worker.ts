// A newer runtime than most tools use: on the older one the WebGPU results for these models are garbage.
import * as ort from 'onnxruntime-web-next/webgpu';
import { upscalePixels } from '@/lib/tiling/upscale';
import { FIX_ORDER, FIXES, MAX_PIXELS, TILE_BLEND, TILE_MARGIN } from '../constants';
import type { Device, FixId, WorkerRequest, WorkerResponse } from '../types';
import { onBrightness } from './luma';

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
const modelFiles = new Map<FixId, Promise<Uint8Array>>();
const sessions = new Map<string, Promise<ort.InferenceSession>>();

async function download(fix: FixId, id: number): Promise<Uint8Array> {
    const { url, bytes: expected, label } = FIXES[fix];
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

function modelFile(fix: FixId, id: number): Promise<Uint8Array> {
    let file = modelFiles.get(fix);
    if (!file) {
        file = download(fix, id);
        modelFiles.set(fix, file);
        // A failed or cancelled download is tried again next time.
        file.catch(() => modelFiles.delete(fix));
    }
    return file;
}

function session(fix: FixId, device: Device, id: number): Promise<ort.InferenceSession> {
    const key = `${fix}:${device}`;
    let created = sessions.get(key);
    if (!created) {
        created = modelFile(fix, id).then((file) =>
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
    pixels: Uint8ClampedArray<ArrayBuffer>;
    width: number;
    height: number;
}

async function readPixels(image: Blob): Promise<Picture> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(image);
    } catch {
        throw new Error('This file could not be opened as an image. Try a PNG, JPEG or WebP file.');
    }
    const { width, height } = bitmap;
    if (width * height > MAX_PIXELS) {
        bitmap.close();
        throw new Error(`This picture is ${Math.round((width * height) / 1e6)} MP. Shrink it below 40 MP first.`);
    }
    const context = new OffscreenCanvas(width, height).getContext('2d');
    if (!context) {
        bitmap.close();
        throw new Error('This browser cannot draw images in the background. Try Chrome, Edge or Firefox.');
    }
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return { pixels: context.getImageData(0, 0, width, height).data, width, height };
}

/** Applies each fix in turn on one device. */
async function restoreOn(device: Device, input: Picture, fixes: FixId[], id: number): Promise<Picture> {
    let picture = input;
    for (const fix of fixes) {
        const model = await session(fix, device, id);
        const { window } = FIXES[fix];
        const run = async (data: Float32Array) => {
            const feeds: Record<string, ort.Tensor> = {
                [model.inputNames[0]]: new ort.Tensor('float32', data, [1, 3, window, window]),
            };
            const output = await model.run(feeds);
            return output[model.outputNames[0]].data as Float32Array;
        };
        const { data, width, height } = await upscalePixels(
            { ...picture, scale: 1 },
            { window, fixed: true, margin: TILE_MARGIN, blend: TILE_BLEND, modelScale: 1 },
            // The deblurring weights fail on saturated colour, so they see brightness only.
            fix === 'deblur' ? onBrightness(run) : run,
            {
                onTile: (done, total) => post({ type: 'progress', id, fix, done: done / total }),
                checkCancel: () => {
                    if (cancelled.has(id)) throw new Cancelled();
                },
            },
        );
        picture = { pixels: data, width, height };
    }
    return picture;
}

const isStop = (error: unknown) => error instanceof Cancelled || error instanceof DownloadFailed;

/** WebGPU first; on a GPU failure the processor, which is slower but has the memory. */
async function restoreAnywhere(input: Picture, fixes: FixId[], id: number) {
    if (await hasWebGpu()) {
        post({ type: 'device', id, device: 'webgpu' });
        try {
            return { picture: await restoreOn('webgpu', input, fixes, id), device: 'webgpu' as const };
        } catch (error) {
            if (isStop(error)) throw error;
            post({
                type: 'device',
                id,
                device: 'wasm',
                note: 'The graphics card could not do it, so the processor does the work. It is slower.',
            });
            const failed = fixes.map((fix) => sessions.get(`${fix}:webgpu`));
            fixes.forEach((fix) => sessions.delete(`${fix}:webgpu`));
            // The graphics memory is handed back before the processor starts on the same picture.
            await Promise.all(
                failed.map((created) => created?.then((model) => model.release()).catch(() => undefined)),
            );
        }
    } else {
        post({
            type: 'device',
            id,
            device: 'wasm',
            note: 'WebGPU is not available in this browser, so the processor does the work. It is slower.',
        });
    }
    return { picture: await restoreOn('wasm', input, fixes, id), device: 'wasm' as const };
}

async function run({ id, image, fixes }: Extract<WorkerRequest, { type: 'run' }>) {
    try {
        if (cancelled.has(id)) throw new Cancelled();
        const input = await readPixels(image);
        const ordered = FIX_ORDER.filter((fix) => fixes.includes(fix));
        const { picture, device } = await restoreAnywhere(input, ordered, id).catch((error: unknown) => {
            if (isStop(error)) throw error;
            const memory = error instanceof RangeError || /memory|allocat/i.test(String(error));
            throw new Error(
                memory
                    ? 'Ran out of memory. Close other tabs, or shrink the picture, then try again.'
                    : 'Fixing failed in this browser. Try a smaller picture.',
                { cause: error },
            );
        });
        if (cancelled.has(id)) throw new Cancelled();
        const { pixels, width, height } = picture;
        post({ type: 'done', id, width, height, device, pixels: pixels.buffer }, [pixels.buffer]);
    } catch (error) {
        post({
            type: 'error',
            id,
            cancelled: error instanceof Cancelled,
            message: error instanceof Error ? error.message : 'This picture could not be fixed.',
        });
    } finally {
        cancelled.delete(id);
    }
}

// One picture at a time: a second run would compete for the same GPU memory.
let queue: Promise<void> = Promise.resolve();

self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
    if (data.type === 'cancel') {
        cancelled.add(data.id);
        downloads.get(data.id)?.abort();
        return;
    }
    queue = queue.then(() => run(data));
};
