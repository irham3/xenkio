export interface Point {
    x: number;
    y: number;
    /** True for part of the object, false for something to leave out. */
    keep: boolean;
}

export interface Box {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
}

/** The part of the mask inside the box, and the smallest box around what is there. */
function extent(mask: Uint8Array, width: number) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    mask.forEach((value, i) => {
        if (!value) return;
        const x = i % width;
        const y = (i - x) / width;
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)];
    });
    return x0 < x1 ? { x0, y0, x1, y1 } : null;
}

/** How well a mask's own outline fits the drawn box, from 0 to 1. */
export function boxFit(mask: Uint8Array, width: number, box: Box): number {
    const own = extent(mask, width);
    if (!own) return 0;
    const area = (b: Box) => (b.x1 - b.x0) * (b.y1 - b.y0);
    const shared =
        Math.max(0, Math.min(own.x1, box.x1) - Math.max(own.x0, box.x0)) *
        Math.max(0, Math.min(own.y1, box.y1) - Math.max(own.y0, box.y0));
    return shared / (area(own) + area(box) - shared);
}

export function clipToBox(mask: Uint8Array, width: number, box: Box): void {
    mask.forEach((_, i) => {
        const x = i % width;
        const y = (i - x) / width;
        if (x < box.x0 || x >= box.x1 || y < box.y0 || y >= box.y1) mask[i] = 0;
    });
}

/** The average over a window of 2r + 1, along rows then columns. */
function blur(values: Float32Array, width: number, height: number, radius: number): Float32Array {
    const pass = (from: Float32Array, length: number, lines: number, step: number, stride: number) => {
        const to = new Float32Array(from.length);
        for (let line = 0; line < lines; line++) {
            const at = (i: number) => line * stride + Math.min(Math.max(i, 0), length - 1) * step;
            let sum = 0;
            for (let i = -radius; i <= radius; i++) sum += from[at(i)];
            for (let i = 0; i < length; i++) {
                to[at(i)] = sum / (2 * radius + 1);
                sum += from[at(i + radius + 1)] - from[at(i - radius)];
            }
        }
        return to;
    };
    return pass(pass(values, width, height, 1, width), height, width, width, 1);
}

/**
 * The opacity of each pixel. `grow` widens (or, below zero, narrows) the selection by about that many pixels,
 * and `soften` fades its edge over about that many.
 */
export function refine(mask: Uint8Array, width: number, height: number, grow: number, soften: number): Uint8Array {
    let values: Float32Array = Float32Array.from(mask, (value) => (value ? 1 : 0));
    if (grow) {
        const spread = blur(values, width, height, Math.abs(grow));
        const enough = grow > 0 ? 0.02 : 0.98;
        values = spread.map((value) => (value > enough ? 1 : 0));
    }
    if (soften) values = blur(values, width, height, soften);
    return Uint8Array.from(values, (value) => Math.round(value * 255));
}
