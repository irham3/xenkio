import type { InferenceSession, Tensor } from 'onnxruntime-web';
import type { WorkerResponse } from '@/features/extend-photo/types';
import {
    alphasCumprod,
    ddimStep,
    gaussianNoise,
    LATENT_SCALE,
    modelImage,
    modelPixels,
    VAE_SCALE,
} from '@/features/extend-photo/lib/diffusion';
import {
    floats,
    gpuSession,
    loadOrt,
    requireWebGpu,
    workerMessage,
    type Ort,
} from '@/features/extend-photo/lib/sd-runtime';
import { SKETCH } from '../constants';
import type { SketchRequest } from '../types';
import { CONTEXT_LENGTH, createClipTokenizer } from './clip-tokenizer';
import { detailFrame, emptyPaper, img2imgTimesteps } from './img2img';

const post = (message: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

const EMBEDDING = CONTEXT_LENGTH * 768;

interface Model {
    ort: Ort;
    tokenize: (text: string) => Int32Array<ArrayBuffer>;
    text: InferenceSession;
    unet: InferenceSession;
    encoder: InferenceSession;
    decoder: InferenceSession;
}

async function fetchText(url: string) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
}

let modelPromise: Promise<Model> | null = null;
function loadModel(): Promise<Model> {
    modelPromise ??= (async () => {
        await requireWebGpu('Sketch to Image needs a browser with WebGPU, such as a recent Chrome or Edge.');
        const ort = await loadOrt();
        const [vocab, merges] = await Promise.all([fetchText(SKETCH.vocab.url), fetchText(SKETCH.merges.url)]);
        const tokenize = createClipTokenizer(JSON.parse(vocab) as Record<string, number>, merges);
        // One after another: each file is read whole into memory while its session is made.
        const text = await gpuSession(ort, SKETCH.textEncoder.url);
        const encoder = await gpuSession(ort, SKETCH.encoder.url);
        const decoder = await gpuSession(ort, SKETCH.decoder.url);
        const unet = await gpuSession(ort, SKETCH.unet.url);
        return { ort, tokenize, text, unet, encoder, decoder };
    })();
    modelPromise.catch(() => {
        modelPromise = null;
    });
    return modelPromise;
}

/** Descriptions already run through the text encoder, so trying again with new noise skips it. */
const embeddings = new Map<string, Float32Array>();
async function embed({ ort, tokenize, text }: Model, prompt: string) {
    const known = embeddings.get(prompt);
    if (known) return known;
    const result = await text.run({ input_ids: new ort.Tensor('int32', tokenize(prompt), [1, CONTEXT_LENGTH]) });
    const embedding = floats(result.last_hidden_state).slice();
    embeddings.set(prompt, embedding);
    return embedding;
}

/** How much grain is added to the drawing, on the -1 to 1 scale, and the size of one grain in pixels. */
const GRAIN = 0.25;
const GRAIN_SIZE = 4;
/** Line drawings keep their layout only with less noise: the grey paper gives the model room to invent. */
const LINE_STRENGTH_DROP = 0.08;

/**
 * Noise in grains of GRAIN_SIZE pixels, smoothly blended between grain centres. Pixel-fine noise survives the
 * model as a speckled texture; grains this size read as surface detail instead.
 */
function softGrain(width: number, height: number, seed: number) {
    const w = Math.ceil(width / GRAIN_SIZE) + 1;
    const h = Math.ceil(height / GRAIN_SIZE) + 1;
    const coarse = gaussianNoise(w * h, seed ^ 0x5bd1e995);
    const grain = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
        const gy = y / GRAIN_SIZE;
        const y0 = Math.floor(gy);
        const fy = gy - y0;
        for (let x = 0; x < width; x++) {
            const gx = x / GRAIN_SIZE;
            const x0 = Math.floor(gx);
            const fx = gx - x0;
            const at = (cx: number, cy: number) => coarse[cy * w + cx];
            const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
            const bottom = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
            grain[y * width + x] = top * (1 - fy) + bottom * fy;
        }
    }
    return grain;
}

/**
 * RGBA pixels as three planes from -1 to 1, the image encoder's input, with grain added. Flat areas of one
 * colour encode to a flat latent the model keeps flat; grain gives it texture to turn into detail. In a line
 * drawing the empty paper becomes neutral grey, or the model keeps a white, washed-out picture.
 */
function planes(pixels: Uint8ClampedArray, width: number, height: number, seed: number) {
    const plane = width * height;
    const { paper, lines: neutral } = emptyPaper(pixels);
    const grain = softGrain(width, height, seed);
    const image = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
        for (let c = 0; c < 3; c++) {
            const value = neutral && paper[i] ? 0 : pixels[i * 4 + c] / 127.5 - 1;
            image[c * plane + i] = Math.max(-1, Math.min(1, value + GRAIN * grain[i]));
        }
    }
    return { image, lines: neutral };
}

/** RGBA pixels resized on a canvas with smoothing, for the detail pass. */
function resized(
    pixels: Uint8ClampedArray<ArrayBuffer>,
    width: number,
    height: number,
    to: { width: number; height: number },
) {
    const source = new OffscreenCanvas(width, height).getContext('2d');
    const target = new OffscreenCanvas(to.width, to.height).getContext('2d', { willReadFrequently: true });
    if (!source || !target) throw new Error('This browser cannot draw images in the background.');
    source.putImageData(new ImageData(pixels, width, height), 0, 0);
    target.imageSmoothingQuality = 'high';
    target.drawImage(source.canvas, 0, 0, to.width, to.height);
    return target.getImageData(0, 0, to.width, to.height).data;
}

interface Pass {
    width: number;
    height: number;
    /** The picture to start from, as image planes. */
    image: Float32Array;
    timesteps: number[];
    seed: number;
}

/**
 * One run of the model at one size: the picture noised to the first step's level, then cleaned step by step,
 * guided by the description. Calls `step` after every step.
 */
async function denoise(
    model: Model,
    states: Tensor,
    { width, height, image, timesteps, seed }: Pass,
    step: () => void,
) {
    const { ort, unet, encoder, decoder } = model;
    const encode = async (planes: Float32Array) => {
        const encoded = await encoder.run({ sample: new ort.Tensor('float32', planes, [1, 3, height, width]) });
        return floats(encoded.latent_sample).map((value) => value * VAE_SCALE);
    };
    const start = await encode(image);
    // The inpainting model also reads what it may keep; here nothing is kept, so it sees an empty grey picture.
    const empty = await encode(new Float32Array(3 * width * height));
    const w = width / LATENT_SCALE;
    const h = height / LATENT_SCALE;
    const cell = w * h;
    const alphas = alphasCumprod();
    const first = alphas[timesteps[0]];
    const latent = gaussianNoise(4 * cell, seed).map(
        (value, i) => Math.sqrt(first) * start[i] + Math.sqrt(1 - first) * value,
    );
    const sample = new Float32Array(2 * 9 * cell);
    for (let b = 0; b < 2; b++) {
        sample.fill(1, b * 9 * cell + 4 * cell, b * 9 * cell + 5 * cell);
        sample.set(empty, b * 9 * cell + 5 * cell);
    }
    const noise = new Float32Array(4 * cell);
    for (const [index, t] of timesteps.entries()) {
        sample.set(latent, 0);
        sample.set(latent, 9 * cell);
        const result = await unet.run({
            sample: new ort.Tensor('float32', sample, [2, 9, h, w]),
            timestep: new ort.Tensor('float32', Float32Array.of(t, t), [2]),
            encoder_hidden_states: states,
        });
        const predicted = floats(result.out_sample);
        for (let i = 0; i < noise.length; i++) {
            const unguided = predicted[noise.length + i];
            noise[i] = unguided + SKETCH.guidance * (predicted[i] - unguided);
        }
        const next = index + 1 < timesteps.length ? alphas[timesteps[index + 1]] : alphas[0];
        ddimStep(latent, noise, alphas[t], next);
        step();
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

async function draw({ id, sketch, prompt, negative, strength, seed }: SketchRequest) {
    const { width, height } = sketch;
    const model = await loadModel();
    const hidden = new Float32Array(2 * EMBEDDING);
    hidden.set(await embed(model, prompt));
    hidden.set(await embed(model, negative), EMBEDDING);
    const states = new model.ort.Tensor('float32', hidden, [2, CONTEXT_LENGTH, 768]);

    const { image, lines } = planes(new Uint8ClampedArray(sketch.pixels), width, height, seed);
    const main = img2imgTimesteps(SKETCH.steps, lines ? strength - LINE_STRENGTH_DROP : strength);
    const detail = img2imgTimesteps(SKETCH.steps, SKETCH.detailStrength);
    const total = main.length + detail.length + 1;
    let done = 0;
    const step = () => post({ type: 'progress', id, done: ++done / total });

    const picture = await denoise(model, states, { width, height, image, timesteps: main, seed }, step);
    // At the working size an eye is a few cells of the model's latent and comes out vague or uneven. Redrawn
    // lightly at a larger size, the layout stays and the small parts get the cells they need.
    const large = detailFrame(width, height);
    const enlarged = resized(picture, width, height, large);
    try {
        return await denoise(
            model,
            states,
            {
                ...large,
                image: modelImage(
                    enlarged,
                    new Uint8Array(large.width * large.height).fill(1),
                    large.width,
                    large.height,
                ),
                timesteps: detail,
                seed: seed + 1,
            },
            step,
        );
    } catch {
        // Some graphics cards cannot hold the larger size; the first picture, enlarged, is still a result.
        return enlarged;
    }
}

self.onmessage = ({ data }: MessageEvent<SketchRequest>) => {
    draw(data)
        .then((pixels) => post({ type: 'done', id: data.id, pixels: pixels.buffer }, [pixels.buffer]))
        .catch((error: unknown) => {
            return post({
                type: 'error',
                id: data.id,
                message: workerMessage(error, 'Drawing failed in this browser.', ', then try again'),
            });
        });
};
