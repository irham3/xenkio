import type { InferenceSession, Tensor } from 'onnxruntime-web';
import { DIFFUSION } from '../constants';
import type { DiffusionRequest, WorkerResponse } from '../types';
import {
    alphasCumprod,
    ddimStep,
    ddimTimesteps,
    gaussianNoise,
    halfToFloat,
    LATENT_SCALE,
    latentMask,
    modelImage,
    modelPixels,
    VAE_SCALE,
} from './diffusion';

type Ort = typeof import('onnxruntime-web');

// Minimal WebGPU surface; the project does not ship @webgpu/types.
interface GpuNavigator {
    gpu?: { requestAdapter(): Promise<object | null> };
}

const post = (message: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

/** The prompt embeddings: 77 tokens of 768 values from the model's text encoder, run once ahead of time. */
const EMBEDDING = 77 * 768;

// This model needs the older runtime: on 1.31 its WebGPU first layer ignores every input channel past the fourth,
// so the mask and the picture never reach the model and it draws noise.
let ortPromise: Promise<Ort> | null = null;
function loadOrt(): Promise<Ort> {
    ortPromise ??= import('onnxruntime-web').then((ort) => {
        ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
        ort.env.logLevel = 'error';
        return ort;
    });
    return ortPromise;
}

async function embedding(url: string): Promise<Float32Array> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bits = new Uint16Array(await response.arrayBuffer());
    if (bits.length !== EMBEDDING) throw new Error('The prompt file is damaged.');
    return Float32Array.from(bits, halfToFloat);
}

interface Model {
    ort: Ort;
    unet: InferenceSession;
    encoder: InferenceSession;
    decoder: InferenceSession;
    /** Prompt and negative prompt, one after the other: the batch of two every step runs. */
    prompts: Float32Array;
}

let modelPromise: Promise<Model> | null = null;
function loadModel(): Promise<Model> {
    modelPromise ??= (async () => {
        const nav: WorkerNavigator & GpuNavigator = navigator;
        if (!(await nav.gpu?.requestAdapter().catch(() => null))) {
            throw new Error('The Best model needs a browser with WebGPU. Use Quick here.');
        }
        const ort = await loadOrt();
        const create = (url: string) =>
            ort.InferenceSession.create(url, {
                executionProviders: ['webgpu'],
                graphOptimizationLevel: 'all',
                logSeverityLevel: 3,
            });
        // One after another: each file is read whole into memory while its session is made.
        const encoder = await create(DIFFUSION.encoder.url);
        const decoder = await create(DIFFUSION.decoder.url);
        const unet = await create(DIFFUSION.unet.url);
        const [prompt, negative] = await Promise.all([
            embedding(DIFFUSION.prompt.url),
            embedding(DIFFUSION.negativePrompt.url),
        ]);
        const prompts = new Float32Array(2 * EMBEDDING);
        prompts.set(prompt);
        prompts.set(negative, EMBEDDING);
        return { ort, unet, encoder, decoder, prompts };
    })();
    modelPromise.catch(() => {
        modelPromise = null;
    });
    return modelPromise;
}

const floats = (tensor: Tensor) => {
    const { data } = tensor;
    if (data instanceof Float32Array) return data;
    throw new Error('The model answered in an unexpected format.');
};

/** How much the soft start is shrunk before it is enlarged again; the enlarging is what blurs it. */
const SOFT_SHRINK = 16;

/**
 * The frame with its empty part softened into broad colour: the frame arrives with the edges of the picture
 * stretched outwards, and shrinking then enlarging it turns those streaks into a smooth wash.
 */
function softStart(pixels: Uint8ClampedArray<ArrayBuffer>, width: number, height: number) {
    const full = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
    const small = new OffscreenCanvas(
        Math.max(4, Math.round(width / SOFT_SHRINK)),
        Math.max(4, Math.round(height / SOFT_SHRINK)),
    ).getContext('2d');
    if (!full || !small) throw new Error('This browser cannot draw images in the background.');
    full.putImageData(new ImageData(pixels, width, height), 0, 0);
    small.imageSmoothingQuality = 'high';
    small.drawImage(full.canvas, 0, 0, small.canvas.width, small.canvas.height);
    full.imageSmoothingQuality = 'high';
    full.drawImage(small.canvas, 0, 0, width, height);
    return full.getImageData(0, 0, width, height).data;
}

async function diffuse({ id, frame, seed }: DiffusionRequest) {
    const { width, height } = frame;
    const { ort, unet, encoder, decoder, prompts } = await loadModel();
    const known = new Uint8Array(frame.known);
    const pixels = new Uint8ClampedArray(frame.pixels);
    const encode = async (image: Float32Array) => {
        const encoded = await encoder.run({ sample: new ort.Tensor('float32', image, [1, 3, height, width]) });
        return floats(encoded.latent_sample).map((value) => value * VAE_SCALE);
    };
    const picture = await encode(modelImage(pixels, known, width, height));
    const soft = await encode(
        modelImage(softStart(pixels, width, height), new Uint8Array(known.length).fill(1), width, height),
    );

    const w = width / LATENT_SCALE;
    const h = height / LATENT_SCALE;
    const cell = w * h;
    const mask = latentMask(known, width, height);
    const alphas = alphasCumprod();
    const timesteps = ddimTimesteps(DIFFUSION.steps);
    // Pure noise lets the model start a new scene above or below the picture, like a collage. A trace of the
    // picture's own colours in the starting noise keeps it continuing the scene instead.
    const start = alphas[timesteps[0]];
    const latent = gaussianNoise(4 * cell, seed).map(
        (value, i) => Math.sqrt(start) * soft[i] + Math.sqrt(1 - start) * value,
    );
    const sample = new Float32Array(2 * 9 * cell);
    const hidden = new ort.Tensor('float32', prompts, [2, 77, 768]);
    const noise = new Float32Array(4 * cell);
    for (const [index, t] of timesteps.entries()) {
        for (let b = 0; b < 2; b++) {
            const offset = b * 9 * cell;
            sample.set(latent, offset);
            sample.set(mask, offset + 4 * cell);
            sample.set(picture, offset + 5 * cell);
        }
        const result = await unet.run({
            sample: new ort.Tensor('float32', sample, [2, 9, h, w]),
            timestep: new ort.Tensor('float32', Float32Array.of(t, t), [2]),
            encoder_hidden_states: hidden,
        });
        const predicted = floats(result.out_sample);
        // The prompt's prediction pushed away from the negative prompt's.
        for (let i = 0; i < noise.length; i++) {
            const negative = predicted[noise.length + i];
            noise[i] = negative + DIFFUSION.guidance * (predicted[i] - negative);
        }
        const next = index + 1 < timesteps.length ? alphas[timesteps[index + 1]] : alphas[0];
        ddimStep(latent, noise, alphas[t], next);
        post({ type: 'progress', id, done: (index + 1) / (timesteps.length + 1) });
    }
    const decoded = await decoder.run({
        latent_sample: new ort.Tensor(
            'float32',
            latent.map((value) => value / VAE_SCALE),
            [1, 4, h, w],
        ),
    });
    return modelPixels(floats(decoded.sample), width, height);
}

self.onmessage = ({ data }: MessageEvent<DiffusionRequest>) => {
    diffuse(data)
        .then((pixels) => post({ type: 'done', id: data.id, pixels: pixels.buffer }, [pixels.buffer]))
        .catch((error: unknown) => {
            const message = error instanceof Error ? error.message : 'Drawing failed in this browser.';
            post({
                type: 'error',
                id: data.id,
                message: /memory|allocate|bad_alloc/i.test(message)
                    ? 'The graphics card ran out of memory. Close other tabs, or use Quick.'
                    : message,
            });
        });
};
