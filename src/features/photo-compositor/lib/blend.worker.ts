import type { InferenceSession } from 'onnxruntime-web';
import { HARMONIZE_MODEL, HARMONIZE_SIDE } from '../constants';
import { blendSubject, type BlendInput, type Harmonizer } from './blend';

export interface BlendRequest extends BlendInput {
    id: number;
    /** Set the colours with the harmonization model; only sent once the model is saved on this device. */
    ai: boolean;
}

export type BlendResponse = { id: number; pixels: Uint8ClampedArray<ArrayBuffer> } | { id: number; error: string };

let session: Promise<InferenceSession> | null = null;

function loadSession() {
    session ??= (async () => {
        const ort = await import('onnxruntime-web');
        // The same runtime files the other model tools use; the service worker keeps them for offline use.
        ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
        ort.env.logLevel = 'error';
        const response = await fetch(HARMONIZE_MODEL.url);
        if (!response.ok)
            throw new Error(`Could not load the ${HARMONIZE_MODEL.label} model (HTTP ${response.status}).`);
        // A small model at 256 pixels: the CPU runtime is quick enough and gives the same answer everywhere.
        return ort.InferenceSession.create(new Uint8Array(await response.arrayBuffer()), {
            executionProviders: ['wasm'],
            graphOptimizationLevel: 'all',
        });
    })();
    // A failed load is tried again next time.
    session.catch(() => (session = null));
    return session;
}

const harmonize: Harmonizer = async (image, mask, side) => {
    const ort = await import('onnxruntime-web');
    const model = await loadSession();
    const result = await model.run({
        image: new ort.Tensor('float32', image, [1, 3, side, side]),
        mask: new ort.Tensor('float32', mask, [1, 1, side, side]),
    });
    return {
        side,
        params: result.params.data as Float32Array,
        attention: result.attention.data as Float32Array,
    };
};

self.onmessage = async ({ data }: MessageEvent<BlendRequest>) => {
    try {
        const pixels = await blendSubject(data, data.ai ? { run: harmonize, side: HARMONIZE_SIDE } : undefined);
        self.postMessage({ id: data.id, pixels } satisfies BlendResponse, { transfer: [pixels.buffer] });
    } catch (error) {
        self.postMessage({
            id: data.id,
            error: error instanceof Error ? error.message : 'The blend failed.',
        } satisfies BlendResponse);
    }
};
