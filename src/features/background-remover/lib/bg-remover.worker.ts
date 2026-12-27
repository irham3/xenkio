import type { BgModelId, WorkerRequest, WorkerResponse } from '../types';
import { BG_MODELS } from '../constants';
import { cleanEdges } from './clean-edges';
import { fitWithin } from './fit-size';
import { keepDrawing, tidyPlainBackdrop } from './keep-drawing';

type Remover = (image: Blob) => Promise<Blob>;

const removers = new Map<BgModelId, Promise<Remover>>();
// ONNX sessions cannot run two inferences at once, so jobs run one after another.
let queue: Promise<void> = Promise.resolve();

function post(message: WorkerResponse) {
    self.postMessage(message);
}

// Minimal WebGPU surface; the project does not ship @webgpu/types.
interface GpuNavigator {
    gpu?: { requestAdapter(): Promise<{ features: ReadonlySet<string> } | null> };
}

async function supportsWebGpuF16(): Promise<boolean> {
    const nav: typeof navigator & GpuNavigator = navigator;
    if (!nav.gpu) return false;
    try {
        const adapter = await nav.gpu.requestAdapter();
        return Boolean(adapter?.features.has('shader-f16'));
    } catch {
        return false;
    }
}

async function createRemover(modelId: BgModelId): Promise<Remover> {
    const { pipeline, env, RawImage } = await import('@huggingface/transformers');
    env.allowLocalModels = false;
    // The service worker already saves every download for offline use; a second copy would double the storage.
    env.useBrowserCache = false;
    // ONNX Runtime logs harmless node-placement warnings as console errors.
    if (env.backends.onnx) env.backends.onnx.logLevel = 'error';

    const model = BG_MODELS[modelId];
    // Only the models that need a GPU are run on it.
    const gpu = model.requiresWebGpu;
    if (gpu && !(await supportsWebGpuF16())) {
        throw new Error('This model needs a browser with WebGPU (16-bit) support.');
    }

    const segmenter = await pipeline('background-removal', model.repo, {
        revision: model.revision,
        device: gpu ? 'webgpu' : 'wasm',
        dtype: gpu ? 'fp16' : 'q8',
        // Each session has its own log level; at the default it prints routine node placement as errors.
        session_options: { logSeverityLevel: 3 },
        progress_callback: (info) => {
            if (info.status === 'progress' && info.file.endsWith('.onnx')) {
                post({ type: 'progress', progress: Math.round(info.progress) });
            }
        },
    });
    post({ type: 'device', device: gpu ? 'webgpu' : 'wasm' });

    return async (blob: Blob) => {
        const input = await RawImage.fromBlob(blob);
        const [output] = await segmenter(input);
        // The model only sets the transparency; the edge still holds the old background's colour.
        if (output.channels === 4 && !keepDrawing(output)) {
            tidyPlainBackdrop(output);
            cleanEdges(output);
        }
        return output.toBlob('image/png');
    };
}

async function shrinkIfLarge(blob: Blob): Promise<Blob> {
    const bitmap = await createImageBitmap(blob);
    const size = fitWithin(bitmap.width, bitmap.height);
    if (!size) {
        bitmap.close();
        return blob;
    }
    const canvas = new OffscreenCanvas(size.width, size.height);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, size.width, size.height);
    bitmap.close();
    return canvas.convertToBlob({ type: 'image/png' });
}

function getRemover(modelId: BgModelId): Promise<Remover> {
    let remover = removers.get(modelId);
    if (!remover) {
        remover = createRemover(modelId);
        // A failed load must not stay cached, so the user can retry.
        remover.catch(() => removers.delete(modelId));
        removers.set(modelId, remover);
    }
    return remover;
}

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
    const request = event.data;

    if (request.type === 'init') {
        getRemover(request.modelId)
            .then(() => post({ type: 'ready', modelId: request.modelId }))
            .catch((error: unknown) =>
                post({
                    type: 'init-error',
                    error: error instanceof Error ? error.message : 'Failed to load model',
                }),
            );
        return;
    }

    const { id, image, modelId } = request;
    queue = queue.then(async () => {
        try {
            const remove = await getRemover(modelId);
            post({ type: 'complete', id, modelId, result: await remove(await shrinkIfLarge(image)) });
        } catch (error) {
            post({
                type: 'process-error',
                id,
                modelId,
                error: error instanceof Error ? error.message : 'Processing failed',
            });
        }
    });
});
