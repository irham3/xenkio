/** RGBA pixels, as in ImageData. */
export interface Pixels {
    width: number;
    height: number;
    data: Uint8ClampedArray;
}

/** A point of the face that should move by (dx, dy), pulling the skin within about `sigma` pixels with it. */
export interface Control {
    x: number;
    y: number;
    dx: number;
    dy: number;
    sigma: number;
}

/** Displacements are worked out on a grid this many pixels apart and blended in between. */
const GRID = 4;
/** Smaller moves than this, in pixels, leave the pixel as it is. */
const STILL = 0.02;

/**
 * Where each output pixel should be read from. The controls are placed where their points end up, so
 * the field pulls each pixel from where it came from. Points with no move hold the skin near them still,
 * and far from every point the field fades to nothing.
 */
function sourceOffset(controls: Control[], x: number, y: number): [number, number] {
    let weight = 0;
    let ox = 0;
    let oy = 0;
    for (const { x: cx, y: cy, dx, dy, sigma } of controls) {
        const ex = x - cx - dx;
        const ey = y - cy - dy;
        const w = Math.exp(-(ex * ex + ey * ey) / (2 * sigma * sigma));
        weight += w;
        ox -= w * dx;
        oy -= w * dy;
    }
    const scale = 1 / Math.max(1, weight);
    return [ox * scale, oy * scale];
}

/** Reads a pixel between pixels, blending the four around it. */
function sample(source: Pixels, x: number, y: number, out: Uint8ClampedArray, at: number) {
    const { width, height, data } = source;
    const fx = Math.min(Math.max(x, 0), width - 1);
    const fy = Math.min(Math.max(y, 0), height - 1);
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(x0 + 1, width - 1);
    const y1 = Math.min(y0 + 1, height - 1);
    const tx = fx - x0;
    const ty = fy - y0;
    const a = (y0 * width + x0) * 4;
    const b = (y0 * width + x1) * 4;
    const c = (y1 * width + x0) * 4;
    const d = (y1 * width + x1) * 4;
    for (let channel = 0; channel < 4; channel++) {
        const top = data[a + channel] + (data[b + channel] - data[a + channel]) * tx;
        const bottom = data[c + channel] + (data[d + channel] - data[c + channel]) * tx;
        out[at + channel] = top + (bottom - top) * ty;
    }
}

/**
 * Moves the skin around the controls. `target` must start as a copy of `source`; only the pixels that
 * move are written, so the faces of a group photo can be warped one after another into one target.
 */
export function warp(source: Pixels, target: Pixels, controls: Control[]): void {
    const moving = controls.filter(({ dx, dy }) => Math.abs(dx) + Math.abs(dy) > STILL);
    if (moving.length === 0) return;
    // The field is next to nothing three widths away from every moving point.
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const { x, y, dx, dy, sigma } of moving) {
        const reach = 3 * sigma + Math.hypot(dx, dy);
        left = Math.min(left, x - reach);
        top = Math.min(top, y - reach);
        right = Math.max(right, x + reach);
        bottom = Math.max(bottom, y + reach);
    }
    const x0 = Math.max(0, Math.floor(left));
    const y0 = Math.max(0, Math.floor(top));
    const x1 = Math.min(source.width - 1, Math.ceil(right));
    const y1 = Math.min(source.height - 1, Math.ceil(bottom));
    if (x1 < x0 || y1 < y0) return;

    // Only the controls that can reach the box matter.
    const near = controls.filter(
        ({ x, y, sigma }) => x > x0 - 3 * sigma && x < x1 + 3 * sigma && y > y0 - 3 * sigma && y < y1 + 3 * sigma,
    );
    const columns = Math.ceil((x1 - x0) / GRID) + 2;
    const rows = Math.ceil((y1 - y0) / GRID) + 2;
    const field = new Float32Array(columns * rows * 2);
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            const [ox, oy] = sourceOffset(near, x0 + column * GRID, y0 + row * GRID);
            const at = (row * columns + column) * 2;
            field[at] = ox;
            field[at + 1] = oy;
        }
    }

    for (let y = y0; y <= y1; y++) {
        const gy = (y - y0) / GRID;
        const row = Math.floor(gy);
        const ty = gy - row;
        for (let x = x0; x <= x1; x++) {
            const gx = (x - x0) / GRID;
            const column = Math.floor(gx);
            const tx = gx - column;
            const a = (row * columns + column) * 2;
            const b = a + 2;
            const c = a + columns * 2;
            const d = c + 2;
            const ox = (field[a] * (1 - tx) + field[b] * tx) * (1 - ty) + (field[c] * (1 - tx) + field[d] * tx) * ty;
            const oy =
                (field[a + 1] * (1 - tx) + field[b + 1] * tx) * (1 - ty) +
                (field[c + 1] * (1 - tx) + field[d + 1] * tx) * ty;
            if (Math.abs(ox) + Math.abs(oy) < STILL) continue;
            sample(source, x + ox, y + oy, target.data, (y * target.width + x) * 4);
        }
    }
}
