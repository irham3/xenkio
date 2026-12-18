import { MODEL_SIZE } from '@/features/object-eraser/constants';
import { MAX_DRAWN_GROWTH, REACH } from '../constants';
import type { Anchor, Sides } from '../types';

export const NO_SIDES: Sides = { left: 0, right: 0, top: 0, bottom: 0 };

/** The sides to add so a picture of this size gets the ratio (width / height), placed by `anchor`. */
export function sidesForRatio(width: number, height: number, ratio: number, anchor: Anchor): Sides {
    if (Math.abs(width / height - ratio) < 1e-3) return NO_SIDES;
    if (ratio > width / height) {
        const extra = Math.round(height * ratio) - width;
        const left = Math.round(extra * anchor);
        return { ...NO_SIDES, left, right: extra - left };
    }
    const extra = Math.round(width / ratio) - height;
    const top = Math.round(extra * anchor);
    return { ...NO_SIDES, top, bottom: extra - top };
}

/** Which way the frame grows, so the page offers left/right or top/bottom placement. */
export const growsSideways = (sides: Sides) => sides.left + sides.right > 0;

export const outputSize = (width: number, height: number, s: Sides) => ({
    width: width + s.left + s.right,
    height: height + s.top + s.bottom,
});

/**
 * The scale of the canvas the model works on. The long side is brought to `longSide` so a square of
 * MODEL_SIZE sees a good part of the picture, and the short side is never below MODEL_SIZE.
 */
export function workScale(width: number, height: number, longSide: number) {
    return Math.max(longSide / Math.max(width, height), MODEL_SIZE / Math.min(width, height));
}

/** The scale at which the whole new canvas fits one model square: the rough guide is drawn there. */
export const guideScale = (width: number, height: number) => MODEL_SIZE / Math.max(width, height);

/**
 * The part of `sides` the model draws: all of it when the area grows by at most MAX_DRAWN_GROWTH, otherwise
 * the same shape scaled down until it does. The rest of the frame is a soft background made from the picture.
 */
export function drawnSides(width: number, height: number, sides: Sides): Sides {
    const area = (k: number) => (width + k * (sides.left + sides.right)) * (height + k * (sides.top + sides.bottom));
    if (area(1) <= MAX_DRAWN_GROWTH * width * height) return sides;
    let low = 0;
    let high = 1;
    for (let i = 0; i < 30; i++) {
        const mid = (low + high) / 2;
        if (area(mid) <= MAX_DRAWN_GROWTH * width * height) low = mid;
        else high = mid;
    }
    const at = (key: keyof Sides) => Math.floor(sides[key] * low);
    return { left: at('left'), right: at('right'), top: at('top'), bottom: at('bottom') };
}

/** Whether a side grows past what the model draws, so the soft background shows there. */
export const hasBackdrop = (sides: Sides, drawn: Sides) =>
    (Object.keys(sides) as (keyof Sides)[]).some((key) => sides[key] > drawn[key]);

/** Window starts along one axis: every `stride` pixels, and always one flush with the far end. */
export function positions(length: number, size: number, stride: number) {
    const last = Math.max(0, length - size);
    const starts: number[] = [];
    for (let at = 0; at < last; at += stride) starts.push(at);
    starts.push(last);
    return starts;
}

/** A summed-area table, so any rectangle's sum is four lookups. */
export function sumTable(values: Uint8Array, width: number, height: number) {
    const table = new Int32Array((width + 1) * (height + 1));
    for (let y = 0; y < height; y++) {
        let row = 0;
        for (let x = 0; x < width; x++) {
            row += values[y * width + x];
            table[(y + 1) * (width + 1) + x + 1] = table[y * (width + 1) + x + 1] + row;
        }
    }
    return table;
}

function sumIn(table: Int32Array, width: number, x: number, y: number, w: number, h: number) {
    const stride = width + 1;
    return (
        table[(y + h) * stride + x + w] -
        table[y * stride + x + w] -
        table[(y + h) * stride + x] +
        table[y * stride + x]
    );
}

/** Mirrors a coordinate that falls outside 0..n-1 back inside, as a reflection about the edge. */
export const reflect = (c: number, n: number) => {
    const period = 2 * n;
    const m = ((c % period) + period) % period;
    return m < n ? m : period - m - 1;
};

/**
 * The canvas seen through mirrors: `pad` pixels on each side reflect the canvas. A square can then sit across
 * an edge, so a new strip along the edge lies between the picture and its mirror image instead of at the
 * square's border. Inpainting models need picture on both sides of a hole; at the border they paint grey.
 */
export function mirrored(known: Uint8Array, width: number, height: number, pad: number) {
    const w = width + 2 * pad;
    const h = height + 2 * pad;
    const knownOut = new Uint8Array(w * h);
    /** Unknown pixels that are on the canvas itself, not mirror images: what a square can actually fill. */
    const realUnknown = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
        const sy = reflect(y - pad, height);
        const inY = y >= pad && y < pad + height;
        for (let x = 0; x < w; x++) {
            const k = known[sy * width + reflect(x - pad, width)];
            knownOut[y * w + x] = k;
            if (!k && inY && x >= pad && x < pad + width) realUnknown[y * w + x] = 1;
        }
    }
    return { known: knownOut, realUnknown, width: w, height: h };
}

/**
 * The next square to fill, in mirrored-canvas coordinates, or null when nothing is left. Among squares that are
 * at least half picture, it scores how much it can fill, less a penalty for hole on its border: a hole with no
 * picture beyond it comes out grey or smeared, so the square should surround the hole where it can.
 */
export function nextWindow(
    known: Uint8Array,
    realUnknown: Uint8Array,
    width: number,
    height: number,
    size = MODEL_SIZE,
    stride = 64,
) {
    const knownSums = sumTable(known, width, height);
    const unknownSums = sumTable(realUnknown, width, height);
    const area = size * size;
    const inner = (size - 2) * (size - 2);
    const penalty = size / 4;
    type Pick = { x: number; y: number; score: number };
    let best: Pick | null = null;
    let fallback: Pick | null = null;
    for (const y of positions(height, size, stride)) {
        for (const x of positions(width, size, stride)) {
            const fillable = sumIn(unknownSums, width, x, y, size, size);
            if (fillable === 0) continue;
            const count = sumIn(knownSums, width, x, y, size, size);
            if (!fallback || count > fallback.score) fallback = { x, y, score: count };
            if (count * 2 < area) continue;
            const border = area - count - (inner - sumIn(knownSums, width, x + 1, y + 1, size - 2, size - 2));
            const score = fillable - penalty * border;
            if (!best || score > best.score) best = { x, y, score };
        }
    }
    const pick = best ?? fallback;
    return pick && { x: pick.x, y: pick.y };
}

/**
 * Within one square, the unknown pixels close enough to known ones to fill now (1), using a chamfer
 * distance. Pixels further than `reach` wait for a later square, which will have this one's fill as context.
 */
export function holesWithin(known: Uint8Array, size = MODEL_SIZE, reach = REACH) {
    const far = 1e9;
    const distance = new Float32Array(size * size);
    for (let p = 0; p < distance.length; p++) distance[p] = known[p] ? 0 : far;
    const diagonal = Math.SQRT2;
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const p = y * size + x;
            let d = distance[p];
            if (x > 0) d = Math.min(d, distance[p - 1] + 1);
            if (y > 0) {
                d = Math.min(d, distance[p - size] + 1);
                if (x > 0) d = Math.min(d, distance[p - size - 1] + diagonal);
                if (x < size - 1) d = Math.min(d, distance[p - size + 1] + diagonal);
            }
            distance[p] = d;
        }
    }
    for (let y = size - 1; y >= 0; y--) {
        for (let x = size - 1; x >= 0; x--) {
            const p = y * size + x;
            let d = distance[p];
            if (x < size - 1) d = Math.min(d, distance[p + 1] + 1);
            if (y < size - 1) {
                d = Math.min(d, distance[p + size] + 1);
                if (x < size - 1) d = Math.min(d, distance[p + size + 1] + diagonal);
                if (x > 0) d = Math.min(d, distance[p + size - 1] + diagonal);
            }
            distance[p] = d;
        }
    }
    const holes = new Uint8Array(size * size);
    let count = 0;
    for (let p = 0; p < holes.length; p++) {
        if (!known[p] && distance[p] <= reach) {
            holes[p] = 1;
            count++;
        }
    }
    // A square with no known pixel at all is filled whole rather than skipped forever.
    if (count === 0) for (let p = 0; p < holes.length; p++) holes[p] = known[p] ? 0 : 1;
    return holes;
}

/**
 * Fills every unknown pixel, one square at a time, calling `fill` with the square's RGBA and its holes.
 * Writes the answers into `pixels` and `known` in place. `progress` gets the share of new pixels drawn.
 *
 * With a `guide` (a rough fill of the whole canvas, made at a small size where the model sees everything at
 * once), unknown pixels beyond a square's hole are shown to the model as that guide. Each hole is then
 * surrounded by context, the far side of it rough but in the right place, so detail does not drift into
 * inventions far from the picture.
 */
export async function extend(
    pixels: Uint8ClampedArray,
    known: Uint8Array,
    width: number,
    height: number,
    fill: (image: Uint8ClampedArray, holes: Uint8Array) => Promise<Uint8ClampedArray>,
    progress: (done: number) => void,
    size = MODEL_SIZE,
    guide?: Uint8ClampedArray,
) {
    const total = known.length - known.reduce((sum, k) => sum + k, 0);
    const pad = size / 2;
    let filled = 0;
    const image = new Uint8ClampedArray(size * size * 4);
    const mask = new Uint8Array(size * size);
    // Each square fills at least one pixel, so this only guards against a mistake turning into a hang.
    for (let guard = 0; guard <= total; guard++) {
        const view = mirrored(known, width, height, pad);
        const at = nextWindow(view.known, view.realUnknown, view.width, view.height, size, Math.max(1, size / 8));
        if (!at) return;
        const x0 = at.x - pad;
        const y0 = at.y - pad;
        for (let row = 0; row < size; row++) {
            const sy = reflect(y0 + row, height);
            for (let col = 0; col < size; col++) {
                const source = sy * width + reflect(x0 + col, width);
                const local = row * size + col;
                mask[local] = known[source];
                image.set((known[source] || !guide ? pixels : guide).subarray(source * 4, source * 4 + 4), local * 4);
            }
        }
        const holes = holesWithin(mask, size);
        // Everything outside the holes is read as picture: known pixels, the guide, or the edge colours.
        const answer = await fill(image, holes);
        for (let row = 0; row < size; row++) {
            const y = y0 + row;
            if (y < 0 || y >= height) continue;
            for (let col = 0; col < size; col++) {
                const x = x0 + col;
                const local = row * size + col;
                if (x < 0 || x >= width || !holes[local] || known[y * width + x]) continue;
                const p = y * width + x;
                pixels.set(answer.subarray(local * 4, local * 4 + 4), p * 4);
                known[p] = 1;
                filled++;
            }
        }
        progress(filled / total);
    }
}

/**
 * Gives each empty pixel the colour of the nearest edge pixel of the picture. The models do not draw from
 * what is under their holes, but a black start pulls MI-GAN towards dark patches.
 */
export function stretchEdges(
    pixels: Uint8ClampedArray,
    width: number,
    height: number,
    box: { x: number; y: number; right: number; bottom: number },
) {
    for (let y = 0; y < height; y++) {
        const fromY = Math.min(box.bottom - 1, Math.max(box.y, y));
        for (let x = 0; x < width; x++) {
            if (y === fromY && x >= box.x && x < box.right) continue;
            const fromX = Math.min(box.right - 1, Math.max(box.x, x));
            pixels.copyWithin((y * width + x) * 4, (fromY * width + fromX) * 4, (fromY * width + fromX) * 4 + 4);
        }
    }
}
