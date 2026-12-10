import type { Box, Stroke } from '../types';
import { MODEL_SIZE } from '../constants';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The pixels a stroke can touch, kept inside the picture. */
export function strokeBounds({ points, radius }: Stroke, width: number, height: number): Box {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const x = clamp(Math.floor(Math.min(...xs) - radius), 0, width);
    const y = clamp(Math.floor(Math.min(...ys) - radius), 0, height);
    return {
        x,
        y,
        width: clamp(Math.ceil(Math.max(...xs) + radius), 0, width) - x,
        height: clamp(Math.ceil(Math.max(...ys) + radius), 0, height) - y,
    };
}

const near = (a: Box, b: Box, gap: number) =>
    a.x <= b.x + b.width + gap &&
    b.x <= a.x + a.width + gap &&
    a.y <= b.y + b.height + gap &&
    b.y <= a.y + a.height + gap;

function union(a: Box, b: Box): Box {
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    return {
        x,
        y,
        width: Math.max(a.x + a.width, b.x + b.width) - x,
        height: Math.max(a.y + a.height, b.y + b.height) - y,
    };
}

/**
 * Joins strokes that are close to each other, so marks far apart are each filled at their own scale
 * instead of one giant, blurry crop. Returns each group's box and the indexes of its strokes.
 */
export function groupStrokes(boxes: Box[], gap = MODEL_SIZE / 4): { box: Box; strokes: number[] }[] {
    let groups = boxes.map((box, i) => ({ box, strokes: [i] }));
    for (let merged = true; merged;) {
        merged = false;
        const next: typeof groups = [];
        for (const group of groups) {
            const hit = next.find((other) => near(other.box, group.box, gap));
            if (hit) {
                hit.box = union(hit.box, group.box);
                hit.strokes.push(...group.strokes);
                merged = true;
            } else next.push({ ...group });
        }
        groups = next;
    }
    return groups;
}

/**
 * The part of the picture the model sees: a square twice the size of the marked area for context, at least
 * the model's own size (so small marks are not enlarged), moved to stay inside the picture.
 */
export function cropFor(box: Box, width: number, height: number): Box {
    const side = Math.max(MODEL_SIZE, 2 * Math.max(box.width, box.height));
    const w = Math.min(side, width);
    const h = Math.min(side, height);
    return {
        x: clamp(Math.round(box.x + box.width / 2 - w / 2), 0, width - w),
        y: clamp(Math.round(box.y + box.height / 2 - h / 2), 0, height - h),
        width: w,
        height: h,
    };
}

/** How far the new pixels fade into the old ones, in image pixels. */
export const featherRadius = (width: number, height: number) => clamp(Math.round(Math.max(width, height) / 256), 2, 24);

/** The box grown on every side, kept inside the picture. */
export function expand(box: Box, by: number, width: number, height: number): Box {
    const x = Math.max(0, box.x - by);
    const y = Math.max(0, box.y - by);
    return {
        x,
        y,
        width: Math.min(width, box.x + box.width + by) - x,
        height: Math.min(height, box.y + box.height + by) - y,
    };
}

/** Cuts a box into rows of at most `pixels` each, top to bottom. */
export function strips({ x, y, width, height }: Box, pixels: number): Box[] {
    const rows = Math.max(1, Math.floor(pixels / Math.max(1, width)));
    return Array.from({ length: Math.ceil(height / rows) }, (_, i) => ({
        x,
        y: y + i * rows,
        width,
        height: Math.min(rows, height - i * rows),
    }));
}

/** The soft edge for one strip, worked out with enough of its surroundings that strips join without a seam. */
export function stripAlpha(paint: Uint8Array, padded: Box, strip: Box, radius: number): Uint8Array {
    const alpha = featherAlpha(paint, padded.width, padded.height, radius);
    const out = new Uint8Array(strip.width * strip.height);
    const left = strip.x - padded.x;
    const top = strip.y - padded.y;
    for (let row = 0; row < strip.height; row++) {
        const start = (top + row) * padded.width + left;
        out.set(alpha.subarray(start, start + strip.width), row * strip.width);
    }
    return out;
}

/** Number of set pixels within `radius` along one axis, by a running sum. */
function slidingSum(
    from: ArrayLike<number>,
    to: Float32Array,
    count: number,
    length: number,
    step: number,
    lineStep: number,
    radius: number,
): void {
    for (let line = 0; line < count; line++) {
        const start = line * lineStep;
        const at = (i: number) => from[start + clamp(i, 0, length - 1) * step];
        let sum = 0;
        for (let i = -radius; i <= radius; i++) sum += at(i);
        for (let i = 0; i < length; i++) {
            to[start + i * step] = sum;
            sum += at(i + radius + 1) - at(i - radius);
        }
    }
}

/** Sum over a square of side 2r+1 around each pixel; edge pixels repeat outwards. */
function boxSum(values: ArrayLike<number>, width: number, height: number, radius: number): Float32Array {
    const rows = new Float32Array(width * height);
    const out = new Float32Array(width * height);
    slidingSum(values, rows, height, width, 1, width, radius);
    slidingSum(rows, out, width, height, width, 1, radius);
    return out;
}

/** The mask grown by `radius` pixels on every side. */
export const dilate = (mask: Uint8Array, width: number, height: number, radius: number): Uint8Array =>
    Uint8Array.from(boxSum(mask, width, height, radius), (sum) => (sum > 0 ? 1 : 0));

/**
 * How much of the new picture each pixel takes, 0 to 255. Painted pixels take all of it; the fade lies
 * outside the paint and ends `2 × radius` away, beyond which the old pixels are not touched at all.
 */
export function featherAlpha(paint: Uint8Array, width: number, height: number, radius: number): Uint8Array {
    const grown = dilate(paint, width, height, radius);
    const area = (2 * radius + 1) ** 2;
    return Uint8Array.from(boxSum(grown, width, height, radius), (sum) => Math.round((sum * 255) / area));
}

/** Blends the model's RGB into `pixels` by `alpha`; transparency stays as it was. */
export function composite(pixels: Uint8ClampedArray, generated: Uint8ClampedArray, alpha: Uint8Array): void {
    for (let p = 0, i = 0; p < alpha.length; p++, i += 4) {
        const a = alpha[p];
        if (a === 0) continue;
        for (let c = 0; c < 3; c++) pixels[i + c] = (generated[i + c] * a + pixels[i + c] * (255 - a)) / 255;
    }
}
