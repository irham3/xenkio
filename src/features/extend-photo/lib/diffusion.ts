/**
 * The arithmetic around Stable Diffusion Inpainting that does not need the model: the frame it draws on, the
 * mask it reads, and the DDIM schedule that turns noise into a picture step by step.
 */

/** The latent the model works in is the picture shrunk 8 times; its UNet halves that three more times. */
export const LATENT_SCALE = 8;
const FRAME_STEP = 64;
export const VAE_SCALE = 0.18215;
const TRAIN_STEPS = 1000;

/** The model's frame for an output of `width` × `height`: the long side at `longSide`, both a multiple of 64. */
export function diffusionFrame(width: number, height: number, longSide: number) {
    const scale = longSide / Math.max(width, height);
    const side = (length: number) => Math.max(FRAME_STEP * 4, Math.round((length * scale) / FRAME_STEP) * FRAME_STEP);
    return { width: side(width), height: side(height) };
}

/** How much of the signal is left after each of the 1,000 training steps (the "scaled linear" schedule). */
export function alphasCumprod(): Float64Array {
    const start = Math.sqrt(0.00085);
    const end = Math.sqrt(0.012);
    const result = new Float64Array(TRAIN_STEPS);
    let product = 1;
    for (let t = 0; t < TRAIN_STEPS; t++) {
        const beta = (start + ((end - start) * t) / (TRAIN_STEPS - 1)) ** 2;
        product *= 1 - beta;
        result[t] = product;
    }
    return result;
}

/** The training steps a run of `steps` visits, from the noisiest down ("leading" spacing, offset 1). */
export function ddimTimesteps(steps: number): number[] {
    const stride = Math.floor(TRAIN_STEPS / steps);
    return Array.from({ length: steps }, (_, i) => (steps - 1 - i) * stride + 1);
}

/**
 * One DDIM step, in place: from the latent at alpha `now` and the predicted noise, the latent at alpha `next`.
 * With no randomness added, the same seed always gives the same picture.
 */
export function ddimStep(latent: Float32Array, noise: Float32Array, now: number, next: number) {
    const keep = Math.sqrt(now);
    const lost = Math.sqrt(1 - now);
    const keepNext = Math.sqrt(next);
    const lostNext = Math.sqrt(1 - next);
    for (let i = 0; i < latent.length; i++) {
        const clean = (latent[i] - lost * noise[i]) / keep;
        latent[i] = keepNext * clean + lostNext * noise[i];
    }
}

/**
 * The mask the model reads, one value per latent cell: 1 where it must draw. A cell counts as known only when
 * every pixel under it is known, so the model never keeps a half-empty edge.
 */
export function latentMask(known: Uint8Array, width: number, height: number): Float32Array {
    const w = width / LATENT_SCALE;
    const h = height / LATENT_SCALE;
    const mask = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            let empty = false;
            for (let dy = 0; dy < LATENT_SCALE && !empty; dy++) {
                const row = (y * LATENT_SCALE + dy) * width + x * LATENT_SCALE;
                for (let dx = 0; dx < LATENT_SCALE; dx++) {
                    if (!known[row + dx]) {
                        empty = true;
                        break;
                    }
                }
            }
            mask[y * w + x] = empty ? 1 : 0;
        }
    }
    return mask;
}

/** RGBA pixels as the model's input: three planes from -1 to 1, with the area to draw set to 0. */
export function modelImage(pixels: Uint8ClampedArray, known: Uint8Array, width: number, height: number) {
    const plane = width * height;
    const image = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
        if (!known[i]) continue;
        for (let c = 0; c < 3; c++) image[c * plane + i] = pixels[i * 4 + c] / 127.5 - 1;
    }
    return image;
}

/** The model's output planes back to RGBA pixels. */
export function modelPixels(planes: Float32Array, width: number, height: number) {
    const plane = width * height;
    const pixels = new Uint8ClampedArray(4 * plane);
    for (let i = 0; i < plane; i++) {
        for (let c = 0; c < 3; c++) pixels[i * 4 + c] = (planes[c * plane + i] + 1) * 127.5;
        pixels[i * 4 + 3] = 255;
    }
    return pixels;
}

/** Seeded standard normal noise (mulberry32 and Box-Muller), so a seed always gives the same picture. */
export function gaussianNoise(length: number, seed: number): Float32Array {
    let state = seed | 0;
    const uniform = () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const noise = new Float32Array(length);
    for (let i = 0; i < length; i++) {
        const u = Math.max(uniform(), 1e-12);
        noise[i] = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * uniform());
    }
    return noise;
}

/** IEEE half-precision bits to a number, for the shipped prompt embeddings. */
export function halfToFloat(bits: number): number {
    const sign = bits & 0x8000 ? -1 : 1;
    const exponent = (bits >> 10) & 0x1f;
    const mantissa = bits & 0x3ff;
    if (exponent === 0) return sign * mantissa * 2 ** -24;
    if (exponent === 31) return mantissa ? Number.NaN : sign * Number.POSITIVE_INFINITY;
    return sign * (1 + mantissa / 1024) * 2 ** (exponent - 15);
}
