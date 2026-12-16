/// <reference lib="webworker" />
import { DEPTH_MODELS, DEPTH_REPO, DEPTH_REVISION, type DepthModelId } from './models';

export interface DepthRequest {
    /** Comes back with the answer, so that a late one is not shown for a newer photo. */
    id: number;
    model: DepthModelId;
    image: ImageData;
}

export type DepthResponse = { id: number } & (
    { type: 'done'; depth: Uint8Array; width: number; height: number; ms: number } | { type: 'error'; error: string }
);

type Estimate = (image: ImageData) => Promise<{ depth: Uint8Array; width: number; height: number }>;

let loaded: { model: DepthModelId; estimate: Promise<Estimate> } | null = null;

async function load(model: DepthModelId): Promise<Estimate> {
    const { env, pipeline, RawImage } = await import('@huggingface/transformers');
    env.allowLocalModels = false;
    // The service worker already saves every download for offline use.
    env.useBrowserCache = false;
    const { device, dtype } = DEPTH_MODELS[model];
    const estimator = await pipeline('depth-estimation', DEPTH_REPO, {
        revision: DEPTH_REVISION,
        device,
        dtype,
        session_options: { logSeverityLevel: 3 },
    });
    return async ({ data, width, height }) => {
        const output = await estimator(new RawImage(data, width, height, 4).rgb());
        const { depth } = Array.isArray(output) ? output[0] : output;
        return { depth: new Uint8Array(depth.data), width: depth.width, height: depth.height };
    };
}

self.onmessage = async ({ data: { id, model, image } }: MessageEvent<DepthRequest>) => {
    try {
        if (loaded?.model !== model) loaded = { model, estimate: load(model) };
        const estimate = await loaded.estimate;
        const began = performance.now();
        const result = await estimate(image);
        const ms = performance.now() - began;
        self.postMessage({ id, type: 'done', ...result, ms } satisfies DepthResponse, [result.depth.buffer]);
    } catch (error) {
        loaded = null;
        const message = error instanceof Error ? error.message : String(error);
        self.postMessage({ id, type: 'error', error: message } satisfies DepthResponse);
    }
};
