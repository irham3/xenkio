import { CUT_THRESHOLD } from '../constants';

/** Rounds up to a multiple of 32, the step the model's layers need. */
export const padTo32 = (value: number) => Math.ceil(value / 32) * 32;

/**
 * RGBA bytes to the model's input: three planes of 0..1 floats, padded to `padWidth` × `padHeight` by repeating
 * the edge pixels, so the padding gives the model nothing to track.
 */
export function toPlanar(rgba: Uint8ClampedArray, width: number, height: number, padWidth: number, padHeight: number) {
    const plane = padWidth * padHeight;
    const out = new Float32Array(3 * plane);
    for (let y = 0; y < padHeight; y++) {
        const row = Math.min(y, height - 1) * width;
        for (let x = 0; x < padWidth; x++) {
            const from = (row + Math.min(x, width - 1)) * 4;
            const to = y * padWidth + x;
            out[to] = rgba[from] / 255;
            out[plane + to] = rgba[from + 1] / 255;
            out[2 * plane + to] = rgba[from + 2] / 255;
        }
    }
    return out;
}

/** The model's output back to RGBA bytes, cropped to `width` × `height`. */
export function fromPlanar(
    planar: ArrayLike<number>,
    padWidth: number,
    padHeight: number,
    width: number,
    height: number,
) {
    const plane = padWidth * padHeight;
    const out = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const from = y * padWidth + x;
            const to = (y * width + x) * 4;
            out[to] = planar[from] * 255;
            out[to + 1] = planar[plane + from] * 255;
            out[to + 2] = planar[2 * plane + from] * 255;
            out[to + 3] = 255;
        }
    }
    return out;
}

/**
 * Whether two frames are different shots. Motion moves pixels but leaves most of the picture alike; a cut
 * changes nearly all of it, and blending across a cut would show both shots at once. Compares a sparse grid.
 */
export function isSceneCut(a: Uint8ClampedArray, b: Uint8ClampedArray) {
    const pixels = a.length / 4;
    const step = Math.max(1, Math.floor(pixels / 4000));
    let total = 0;
    let count = 0;
    for (let p = 0; p < pixels; p += step) {
        const i = p * 4;
        total += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
        count++;
    }
    return total / (count * 3 * 255) > CUT_THRESHOLD;
}
