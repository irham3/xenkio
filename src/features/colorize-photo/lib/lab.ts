/**
 * The model guesses colour only: it reads a grey picture and returns the a and b channels of CIE Lab (D65), the
 * constants OpenCV uses, which the published weights were trained with. The brightness always comes from the
 * full-size original, so the detail stays sharp however small the square the model saw.
 */

const XN = 0.950456;
const ZN = 1.088754;
const EPSILON = 0.008856;

/** sRGB byte to linear light. */
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
    const c = i / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

/** Linear light (0 to 1, in steps of 1 / ENCODE_STEPS) to an sRGB byte. */
const ENCODE_STEPS = 1 << 14;
const ENCODE = Uint8ClampedArray.from({ length: ENCODE_STEPS + 1 }, (_, i) => {
    const c = i / ENCODE_STEPS;
    return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255);
});

const encode = (linear: number) => ENCODE[Math.round(Math.min(1, Math.max(0, linear)) * ENCODE_STEPS)];

const forward = (t: number) => (t > EPSILON ? Math.cbrt(t) : 7.787 * t + 16 / 116);
const inverse = (t: number) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);

/** Relative luminance of one RGBA pixel. */
const luminance = (pixels: ArrayLike<number>, i: number) =>
    0.212671 * LINEAR[pixels[i]] + 0.71516 * LINEAR[pixels[i + 1]] + 0.072169 * LINEAR[pixels[i + 2]];

/**
 * The model's input: the picture's Lab lightness with no colour, back in RGB (grey, 0 to 1), planar. `pixels` is
 * RGBA already scaled to the model's square.
 */
export function greyInput(pixels: ArrayLike<number>): Float32Array<ArrayBuffer> {
    const n = pixels.length / 4;
    const input = new Float32Array(3 * n);
    for (let p = 0; p < n; p++) {
        const grey = encode(luminance(pixels, 4 * p)) / 255;
        input[p] = input[n + p] = input[2 * n + p] = grey;
    }
    return input;
}

/** One of the model's planes at a point between its pixels. */
function sample(plane: Float32Array, side: number, x: number, y: number) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = Math.min(x0 + 1, side - 1);
    const y1 = Math.min(y0 + 1, side - 1);
    const fx = x - x0;
    const fy = y - y0;
    const top = plane[y0 * side + x0] * (1 - fx) + plane[y0 * side + x1] * fx;
    const bottom = plane[y1 * side + x0] * (1 - fx) + plane[y1 * side + x1] * fx;
    return top * (1 - fy) + bottom * fy;
}

/**
 * How much of a model's colour to keep. Photo-trained DDColor paints more colour than photos have, and paints dark
 * areas as boldly as light ones, so black cloth comes out purple or blue: its colour is scaled by `scale`, and the most
 * allowed grows with lightness up to `most` from L 55; anything near the limit is eased into it rather than cut.
 * Colour weaker than `faint` then fades out, and weaker than `faint` + 14 where the picture is plain: the models leave
 * soft pink and blue patches on plain grey backdrops. Tuned per model on colour photos, comics, book illustrations
 * and skies turned grey and coloured again.
 */
export interface Taming {
    scale: number;
    most: number;
    faint: number;
}
const DARK = 15;
const LIGHT = 55;
function tame(lightness: number, a: number, b: number, faint: number, { scale, most }: Taming): number {
    const t = Math.min(1, Math.max(0, (lightness - DARK) / (LIGHT - DARK)));
    const limit = most * t * t * (3 - 2 * t);
    const chroma = Math.hypot(a, b) * scale;
    if (limit <= 0 || chroma <= 0) return 0;
    const kept = limit * Math.tanh(chroma / limit);
    return (scale * kept * kept * kept) / (chroma * (kept * kept + faint * faint));
}

const MORE_WHEN_PLAIN = 14;
const PLAIN_RADIUS = 8;
/** Below this spread of lightness (Lab L) around a point it counts as plain; above TEXTURED, as textured. */
const PLAIN = 1;
const TEXTURED = 4;

/**
 * How weak colour may be before it fades out, at each point of the model's square: higher where the lightness barely
 * changes nearby. `pixels` is RGBA, `side` × `side`.
 */
export function faintLimits(pixels: ArrayLike<number>, side: number, faint: number): Float32Array<ArrayBuffer> {
    const row = side + 1;
    const sums = new Float64Array(row * row);
    const squares = new Float64Array(row * row);
    for (let y = 0; y < side; y++) {
        for (let x = 0; x < side; x++) {
            const lightness = 116 * forward(luminance(pixels, 4 * (y * side + x))) - 16;
            const at = (y + 1) * row + x + 1;
            sums[at] = lightness + sums[at - 1] + sums[at - row] - sums[at - row - 1];
            squares[at] = lightness * lightness + squares[at - 1] + squares[at - row] - squares[at - row - 1];
        }
    }
    const limits = new Float32Array(side * side);
    for (let y = 0; y < side; y++) {
        const top = Math.max(0, y - PLAIN_RADIUS) * row;
        const bottom = Math.min(side, y + PLAIN_RADIUS + 1) * row;
        for (let x = 0; x < side; x++) {
            const left = Math.max(0, x - PLAIN_RADIUS);
            const right = Math.min(side, x + PLAIN_RADIUS + 1);
            const area = ((bottom - top) / row) * (right - left);
            const box = (table: Float64Array) =>
                (table[bottom + right] - table[top + right] - table[bottom + left] + table[top + left]) / area;
            const mean = box(sums);
            const spread = Math.sqrt(Math.max(0, box(squares) - mean * mean));
            const t = Math.min(1, Math.max(0, (spread - PLAIN) / (TEXTURED - PLAIN)));
            limits[y * side + x] = faint + MORE_WHEN_PLAIN * (1 - t * t * (3 - 2 * t));
        }
    }
    return limits;
}

export interface Colours {
    /** Planar a then b, `side` × `side` each. */
    ab: Float32Array;
    /** From faintLimits, `side` × `side`. */
    faint: Float32Array;
    taming: Taming;
    side: number;
}

/**
 * The original's lightness with the model's colours, tamed, stretched over it. `strength` scales the colour: 0 gives
 * the grey picture, 1 the tamed colour. Transparency is kept.
 */
export function addColour(
    pixels: Uint8ClampedArray,
    width: number,
    height: number,
    { ab, faint, taming, side }: Colours,
    strength: number,
): Uint8ClampedArray<ArrayBuffer> {
    const out = new Uint8ClampedArray(pixels.length);
    const a = ab.subarray(0, side * side);
    const b = ab.subarray(side * side);
    const clamp = (v: number) => Math.min(side - 1, Math.max(0, v));
    for (let y = 0; y < height; y++) {
        const sy = clamp(((y + 0.5) * side) / height - 0.5);
        for (let x = 0; x < width; x++) {
            const sx = clamp(((x + 0.5) * side) / width - 0.5);
            const i = 4 * (y * width + x);
            const fy = forward(luminance(pixels, i));
            const ca = sample(a, side, sx, sy);
            const cb = sample(b, side, sx, sy);
            const scale = strength * tame(116 * fy - 16, ca, cb, sample(faint, side, sx, sy), taming);
            const lx = XN * inverse(fy + (ca * scale) / 500);
            const ly = inverse(fy);
            const lz = ZN * inverse(fy - (cb * scale) / 200);
            out[i] = encode(3.240479 * lx - 1.53715 * ly - 0.498535 * lz);
            out[i + 1] = encode(-0.969256 * lx + 1.875991 * ly + 0.041556 * lz);
            out[i + 2] = encode(0.055648 * lx - 0.204043 * ly + 1.057311 * lz);
            out[i + 3] = pixels[i + 3];
        }
    }
    return out;
}
