/**
 * Blends a placed cut-out into the photo around it, on raw pixels so it can run in a worker:
 * cleaner edge colours, colour matched to the nearby scene, matched focus and grain, a smooth
 * edge correction (a Poisson membrane) and light wrap.
 */

export interface BlendSettings {
    /** Pull the subject's colours toward the scene around it. */
    match: number;
    /** Melt the edge colours into the scene. */
    edges: number;
    /** Let the scene's light spill over the edge. */
    wrap: number;
    /** Match the scene's focus and grain. */
    grain: number;
}

export interface BlendInput {
    width: number;
    height: number;
    /** The scene under the crop, opaque. */
    background: Uint8ClampedArray;
    /** The placed cut-out in the same frame, transparent around it. */
    subject: Uint8ClampedArray;
    /** Drawn subject height in crop pixels; radii are shares of it. */
    subjectHeight: number;
    settings: BlendSettings;
    seed: number;
}

type Plane = Float32Array;

const TRUSTED_ALPHA = 0.98;
const INSIDE_ALPHA = 0.5;
/** Scene pixels this far from the subject, as a share of its height, describe its surroundings. */
const RING = 0.25;
/** Lightness slopes beyond this make a flat scene crush the subject. */
const SLOPE_RANGE: [number, number] = [0.6, 1.6];
/** The edge correction fades over this share of the subject height. */
const EDGE_REACH = 0.02;
const EDGE_CLAMP = 0.25;
const MEMBRANE_SIDE = 160;
const WRAP_RADIUS = 0.012;
const WRAP_MAX = 0.55;
const MAX_FOCUS_SIGMA = 2.5;
/** Focus is read from the ground this close above the feet (a share of the subject height): the same distance from the camera. */
const GROUND_BAND = 0.15;
const MAX_GRAIN = 0.08;
const SAMPLE_SIDE = 384;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/* ---------- Colour ---------- */

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055);
const labF = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
const labFInverse = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
const WHITE = [0.95047, 1, 1.08883];

function toLab(r: number, g: number, b: number, out: number[]) {
    const lr = toLinear(r),
        lg = toLinear(g),
        lb = toLinear(b);
    const x = labF((0.4124 * lr + 0.3576 * lg + 0.1805 * lb) / WHITE[0]);
    const y = labF(0.2126 * lr + 0.7152 * lg + 0.0722 * lb);
    const z = labF((0.0193 * lr + 0.1192 * lg + 0.9505 * lb) / WHITE[2]);
    out[0] = 116 * y - 16;
    out[1] = 500 * (x - y);
    out[2] = 200 * (y - z);
}

function fromLab(l: number, a: number, bb: number, out: number[]) {
    const fy = (l + 16) / 116;
    const x = WHITE[0] * labFInverse(fy + a / 500);
    const y = labFInverse(fy);
    const z = WHITE[2] * labFInverse(fy - bb / 200);
    out[0] = clamp01(toSrgb(3.2406 * x - 1.5372 * y - 0.4986 * z));
    out[1] = clamp01(toSrgb(-0.9689 * x + 1.8758 * y + 0.0415 * z));
    out[2] = clamp01(toSrgb(0.0557 * x - 0.204 * y + 1.057 * z));
}

/* ---------- Planes ---------- */

function planes(rgba: Uint8ClampedArray, n: number): [Plane, Plane, Plane, Plane] {
    const out: [Plane, Plane, Plane, Plane] = [
        new Float32Array(n),
        new Float32Array(n),
        new Float32Array(n),
        new Float32Array(n),
    ];
    for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) out[c][i] = rgba[i * 4 + c] / 255;
    return out;
}

function luma(r: Plane, g: Plane, b: Plane) {
    const out = new Float32Array(r.length);
    for (let i = 0; i < r.length; i++) out[i] = 0.2126 * r[i] + 0.7152 * g[i] + 0.0722 * b[i];
    return out;
}

/** One running-sum box blur along rows, then columns. */
function boxBlur(src: Plane, w: number, h: number, radius: number, tmp: Plane, dst: Plane) {
    const r = Math.max(0, Math.round(radius));
    if (r === 0) {
        dst.set(src);
        return;
    }
    const span = 2 * r + 1;
    for (let y = 0; y < h; y++) {
        const row = y * w;
        let sum = 0;
        for (let x = -r - 1; x < r; x++) sum += src[row + Math.min(w - 1, Math.max(0, x))];
        for (let x = 0; x < w; x++) {
            sum += src[row + Math.min(w - 1, x + r)] - src[row + Math.max(0, x - r - 1)];
            tmp[row + x] = sum / span;
        }
    }
    for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let y = -r - 1; y < r; y++) sum += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (let y = 0; y < h; y++) {
            sum += tmp[Math.min(h - 1, y + r) * w + x] - tmp[Math.max(0, y - r - 1) * w + x];
            dst[y * w + x] = sum / span;
        }
    }
}

/** Gaussian blur from three box passes (sigma in pixels). */
export function gaussian(src: Plane, w: number, h: number, sigma: number): Plane {
    const out = new Float32Array(src);
    if (sigma < 0.3) return out;
    const tmp = new Float32Array(src.length);
    const pass = new Float32Array(src.length);
    // Three boxes of width b have variance 3 (b² − 1) / 12.
    const radius = (Math.sqrt(4 * sigma * sigma + 1) - 1) / 2;
    for (let i = 0; i < 3; i++) {
        boxBlur(out, w, h, radius, tmp, pass);
        out.set(pass);
    }
    return out;
}

/** City-block-ish distance (chamfer 3-4) to the nearest pixel where `inside` differs from `want`. */
function distance(inside: Uint8Array, w: number, h: number, want: 0 | 1): Plane {
    const far = 1e9;
    const d = new Float32Array(w * h);
    for (let i = 0; i < d.length; i++) d[i] = inside[i] === want ? far : 0;
    const relax = (i: number, j: number, cost: number) => {
        if (d[j] + cost < d[i]) d[i] = d[j] + cost;
    };
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (d[i] === 0) continue;
            if (x > 0) relax(i, i - 1, 3);
            if (y > 0) {
                relax(i, i - w, 3);
                if (x > 0) relax(i, i - w - 1, 4);
                if (x < w - 1) relax(i, i - w + 1, 4);
            }
        }
    for (let y = h - 1; y >= 0; y--)
        for (let x = w - 1; x >= 0; x--) {
            const i = y * w + x;
            if (d[i] === 0) continue;
            if (x < w - 1) relax(i, i + 1, 3);
            if (y < h - 1) {
                relax(i, i + w, 3);
                if (x < w - 1) relax(i, i + w + 1, 4);
                if (x > 0) relax(i, i + w - 1, 4);
            }
        }
    for (let i = 0; i < d.length; i++) d[i] /= 3;
    return d;
}

/* ---------- 1. Edge colours without the old background ---------- */

/**
 * Half-transparent edge pixels still carry the old background's colour. Their true colour is taken
 * from the nearest solid pixels instead (a push-pull fill), which also fills the transparent area so
 * later blurs never pull in black.
 */
export function cleanEdgeColours(channels: Plane[], alpha: Plane, w: number, h: number): Plane[] {
    const weight = new Float32Array(alpha.length);
    for (let i = 0; i < alpha.length; i++) weight[i] = alpha[i] >= TRUSTED_ALPHA ? 1 : 0;
    return channels.map((channel) => {
        const filled = pushPull(channel, weight, w, h);
        for (let i = 0; i < alpha.length; i++) if (weight[i] === 1) filled[i] = channel[i];
        return filled;
    });
}

function pushPull(value: Plane, weight: Plane, w: number, h: number): Plane {
    if (w <= 1 && h <= 1) {
        const out = new Float32Array(1);
        out[0] = weight[0] > 0 ? value[0] : 0;
        return out;
    }
    const cw = Math.ceil(w / 2),
        ch = Math.ceil(h / 2);
    const coarseValue = new Float32Array(cw * ch);
    const coarseWeight = new Float32Array(cw * ch);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            const j = (y >> 1) * cw + (x >> 1);
            coarseValue[j] += value[i] * weight[i];
            coarseWeight[j] += weight[i];
        }
    for (let j = 0; j < coarseValue.length; j++) {
        if (coarseWeight[j] > 0) coarseValue[j] /= coarseWeight[j];
        coarseWeight[j] = Math.min(1, coarseWeight[j]);
    }
    const coarse = pushPull(coarseValue, coarseWeight, cw, ch);
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            const up = sampleBilinear(coarse, cw, ch, (x - 0.5) / 2, (y - 0.5) / 2);
            out[i] = weight[i] * value[i] + (1 - weight[i]) * up;
        }
    return out;
}

function sampleBilinear(src: Plane, w: number, h: number, fx: number, fy: number) {
    const x = Math.min(w - 1, Math.max(0, fx));
    const y = Math.min(h - 1, Math.max(0, fy));
    const x0 = Math.floor(x),
        y0 = Math.floor(y);
    const x1 = Math.min(w - 1, x0 + 1),
        y1 = Math.min(h - 1, y0 + 1);
    const tx = x - x0,
        ty = y - y0;
    const top = src[y0 * w + x0] * (1 - tx) + src[y0 * w + x1] * tx;
    const bottom = src[y1 * w + x0] * (1 - tx) + src[y1 * w + x1] * tx;
    return top * (1 - ty) + bottom * ty;
}

/* ---------- 2. Colour matched to the surroundings ---------- */

function percentile(sorted: Float32Array, p: number) {
    return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))];
}

interface Tones {
    /** Lightness at the 5th, 50th and 95th percentile. */
    l: [number, number, number];
    /** Mean a and b of the darker and the lighter third. */
    shadow: [number, number];
    light: [number, number];
}

function tonesOf(lab: Float32Array[], pick: (i: number) => boolean, n: number): Tones | null {
    const indices: number[] = [];
    const step = Math.max(1, Math.floor(n / 65_536));
    for (let i = 0; i < n; i += step) if (pick(i)) indices.push(i);
    if (indices.length < 32) return null;
    const ls = Float32Array.from(indices, (i) => lab[0][i]).sort();
    const low = percentile(ls, 1 / 3),
        high = percentile(ls, 2 / 3);
    const sums = [0, 0, 0, 0, 0, 0];
    for (const i of indices) {
        const band = lab[0][i] <= low ? 0 : lab[0][i] >= high ? 3 : -1;
        if (band < 0) continue;
        sums[band] += lab[1][i];
        sums[band + 1] += lab[2][i];
        sums[band + 2] += 1;
    }
    const mean = (k: number) => [sums[k] / Math.max(1, sums[k + 2]), sums[k + 1] / Math.max(1, sums[k + 2])];
    return {
        l: [percentile(ls, 0.05), percentile(ls, 0.5), percentile(ls, 0.95)],
        shadow: mean(0) as [number, number],
        light: mean(3) as [number, number],
    };
}

/** Maps lightness through the subject's and scene's 5/50/95 % points, with bounded slopes. */
function mapLightness(l: number, from: Tones, to: Tones) {
    const slope = (k: number) => {
        const span = from.l[k + 1] - from.l[k];
        const raw = span > 1e-3 ? (to.l[k + 1] - to.l[k]) / span : 1;
        return Math.min(SLOPE_RANGE[1], Math.max(SLOPE_RANGE[0], raw));
    };
    if (l <= from.l[1]) return to.l[1] - (from.l[1] - l) * slope(0);
    return to.l[1] + (l - from.l[1]) * slope(1);
}

function matchToSurroundings(
    rgb: Plane[],
    inside: Uint8Array,
    ring: Uint8Array,
    background: Plane[],
    strength: number,
) {
    const n = inside.length;
    if (strength <= 0) return;
    const subjectLab = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    const sceneLab = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    const lab = [0, 0, 0];
    for (let i = 0; i < n; i++) {
        if (inside[i]) {
            toLab(rgb[0][i], rgb[1][i], rgb[2][i], lab);
            for (let c = 0; c < 3; c++) subjectLab[c][i] = lab[c];
        }
        if (ring[i]) {
            toLab(background[0][i], background[1][i], background[2][i], lab);
            for (let c = 0; c < 3; c++) sceneLab[c][i] = lab[c];
        }
    }
    const from = tonesOf(subjectLab, (i) => inside[i] === 1, n);
    const to = tonesOf(sceneLab, (i) => ring[i] === 1, n);
    if (!from || !to) return;
    const out = [0, 0, 0];
    const span = Math.max(1, from.l[2] - from.l[0]);
    for (let i = 0; i < n; i++) {
        // Edge pixels outside the solid shape are changed too, so the fringe matches.
        toLab(rgb[0][i], rgb[1][i], rgb[2][i], lab);
        const t = clamp01((lab[0] - from.l[0]) / span);
        const shiftA = (to.shadow[0] - from.shadow[0]) * (1 - t) + (to.light[0] - from.light[0]) * t;
        const shiftB = (to.shadow[1] - from.shadow[1]) * (1 - t) + (to.light[1] - from.light[1]) * t;
        const l = lab[0] + strength * (mapLightness(lab[0], from, to) - lab[0]);
        fromLab(l, lab[1] + strength * shiftA, lab[2] + strength * shiftB, out);
        for (let c = 0; c < 3; c++) rgb[c][i] = out[c];
    }
}

/* ---------- 3. Focus and grain ---------- */

/** Mean absolute Laplacian over the picked pixels: how much fine detail there is. */
function detail(y: Plane, w: number, h: number, pick: (i: number) => boolean) {
    let sum = 0,
        count = 0;
    for (let row = 1; row < h - 1; row++)
        for (let x = 1; x < w - 1; x++) {
            const i = row * w + x;
            if (!pick(i)) continue;
            sum += Math.abs(4 * y[i] - y[i - 1] - y[i + 1] - y[i - w] - y[i + w]);
            count++;
        }
    return count > 64 ? sum / count : null;
}

/**
 * Noise level from the median response of a filter that ignores smooth shading (Immerkær's kernel).
 * The median keeps edges and texture from counting as noise.
 */
export function noiseSigma(y: Plane, w: number, h: number, pick: (i: number) => boolean) {
    const responses: number[] = [];
    for (let row = 1; row < h - 1; row++)
        for (let x = 1; x < w - 1; x++) {
            const i = row * w + x;
            if (!pick(i)) continue;
            const v =
                y[i - w - 1] -
                2 * y[i - w] +
                y[i - w + 1] -
                2 * y[i - 1] +
                4 * y[i] -
                2 * y[i + 1] +
                y[i + w - 1] -
                2 * y[i + w] +
                y[i + w + 1];
            responses.push(Math.abs(v));
        }
    if (responses.length < 64) return null;
    responses.sort((a, b) => a - b);
    // The kernel's response to white noise has 6 times its spread; |N(0, s)| has median 0.6745 s.
    return responses[responses.length >> 1] / (0.6745 * 6);
}

/** A window of at most SAMPLE_SIDE pixels around the subject, so the focus search stays quick. */
function sampleWindow(inside: Uint8Array, w: number, h: number) {
    let sx = 0,
        sy = 0,
        count = 0;
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++)
            if (inside[y * w + x]) {
                sx += x;
                sy += y;
                count++;
            }
    const cx = count ? sx / count : w / 2,
        cy = count ? sy / count : h / 2;
    const ww = Math.min(w, SAMPLE_SIDE),
        wh = Math.min(h, SAMPLE_SIDE);
    const x0 = Math.round(Math.min(w - ww, Math.max(0, cx - ww / 2)));
    const y0 = Math.round(Math.min(h - wh, Math.max(0, cy - wh / 2)));
    return { x0, y0, w: ww, h: wh };
}

/** The part of the surroundings at the subject's feet. */
function groundOf(ring: Uint8Array, inside: Uint8Array, w: number, h: number, band: number) {
    let feet = -1;
    for (let i = 0; i < inside.length; i++) if (inside[i]) feet = Math.floor(i / w);
    const out = new Uint8Array(ring.length);
    if (feet < 0) return out;
    const from = Math.max(0, Math.floor(feet - band));
    for (let i = from * w; i < w * h; i++) out[i] = ring[i];
    return out;
}

function crop(src: Plane | Uint8Array, w: number, box: { x0: number; y0: number; w: number; h: number }) {
    const out = new Float32Array(box.w * box.h);
    for (let y = 0; y < box.h; y++)
        for (let x = 0; x < box.w; x++) out[y * box.w + x] = src[(box.y0 + y) * w + box.x0 + x];
    return out;
}

/**
 * Below this much detail the ground is plain (a wall, sky, smooth floor) and says nothing about focus.
 * Noise alone of spread s gives a mean absolute Laplacian of about 3.6 s.
 */
export function textureFloor(noise: number) {
    return Math.max(0.004, 1.5 * 3.6 * noise);
}

/** The blur that brings the subject's fine detail down to the scene's, or 0 when it is already softer. */
export function focusSigma(subjectLuma: Plane, insideMask: Plane, w: number, h: number, target: number) {
    const solid = (i: number) => insideMask[i] > 0.5;
    const start = detail(subjectLuma, w, h, solid);
    if (start === null || start <= target * 1.1) return 0;
    let low = 0,
        high = MAX_FOCUS_SIGMA;
    for (let step = 0; step < 7; step++) {
        const mid = (low + high) / 2;
        const value = detail(gaussian(subjectLuma, w, h, mid), w, h, solid);
        if (value !== null && value > target) low = mid;
        else high = mid;
    }
    return (low + high) / 2;
}

function mulberry32(seed: number) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/* ---------- 4. Edge correction (Poisson membrane) ---------- */

/**
 * A smooth field equal to the colour step across the subject's edge and harmonic inside, solved on a
 * coarse grid (the field is smooth, so a coarse solve is enough) and read back bilinearly.
 */
export function membrane(step: Plane, fixed: Uint8Array, w: number, h: number): Plane {
    const factor = Math.max(1, Math.ceil(Math.max(w, h) / MEMBRANE_SIDE));
    const cw = Math.ceil(w / factor),
        ch = Math.ceil(h / factor);
    const value = new Float32Array(cw * ch);
    const count = new Float32Array(cw * ch);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (!fixed[i]) continue;
            const j = Math.floor(y / factor) * cw + Math.floor(x / factor);
            value[j] += step[i];
            count[j]++;
        }
    const held = new Uint8Array(cw * ch);
    for (let j = 0; j < value.length; j++)
        if (count[j] > 0) {
            value[j] /= count[j];
            held[j] = 1;
        }
    // Successive over-relaxation with mirrored borders.
    const omega = 1.9;
    for (let pass = 0; pass < 600; pass++) {
        for (let y = 0; y < ch; y++)
            for (let x = 0; x < cw; x++) {
                const j = y * cw + x;
                if (held[j]) continue;
                const left = value[x > 0 ? j - 1 : j + (cw > 1 ? 1 : 0)];
                const right = value[x < cw - 1 ? j + 1 : j - (cw > 1 ? 1 : 0)];
                const up = value[y > 0 ? j - cw : j + (ch > 1 ? cw : 0)];
                const down = value[y < ch - 1 ? j + cw : j - (ch > 1 ? cw : 0)];
                value[j] += omega * ((left + right + up + down) / 4 - value[j]);
            }
    }
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++)
            out[y * w + x] = sampleBilinear(value, cw, ch, (x + 0.5) / factor - 0.5, (y + 0.5) / factor - 0.5);
    return out;
}

/* ---------- The whole pass ---------- */

/** Returns the blended subject layer (straight alpha), to be drawn over the scene. */
/** What the harmonization model returns for one square picture: see scripts/harmonize-models/export.py. */
export interface Harmonized {
    side: number;
    /** 12 planes: a 3 x 3 colour matrix, row-major, then a 3-vector offset, on ImageNet-normalised RGB. */
    params: Float32Array;
    /** How much of the change to keep, per pixel. */
    attention: Float32Array;
}

/** Runs the harmonization model on a square composite (3 normalised planes) and its mask. */
export type Harmonizer = (image: Float32Array, mask: Float32Array, side: number) => Promise<Harmonized>;

const IMAGENET_MEAN = [0.485, 0.456, 0.406];
const IMAGENET_STD = [0.229, 0.224, 0.225];

/** Shrinks a plane to a square of `side` (blurred first, so a large crop does not alias). */
function toSquare(src: Plane, w: number, h: number, side: number): Plane {
    const soft = gaussian(src, w, h, Math.max(w, h) / side / 2);
    const out = new Float32Array(side * side);
    for (let y = 0; y < side; y++)
        for (let x = 0; x < side; x++)
            out[y * side + x] = sampleBilinear(soft, w, h, ((x + 0.5) * w) / side - 0.5, ((y + 0.5) * h) / side - 0.5);
    return out;
}

/**
 * The model's colour change, read back at the crop's own size and applied to each subject pixel, as
 * PCT-Net's full-resolution branch does: the colour matrix acts on the normalised pixel, the result is
 * clamped, then mixed with the original by the attention map and by `strength`.
 */
export function applyHarmonized(
    rgb: Plane[],
    alpha: Plane,
    w: number,
    h: number,
    { side, params, attention }: Harmonized,
    strength: number,
) {
    const plane = (k: number) => params.subarray(k * side * side, (k + 1) * side * side);
    const at = (src: Float32Array, x: number, y: number) =>
        sampleBilinear(src, side, side, ((x + 0.5) * side) / w - 0.5, ((y + 0.5) * side) / h - 0.5);
    const p = Array.from({ length: 12 }, (_, k) => plane(k));
    const normalised = [0, 0, 0];
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (alpha[i] === 0) continue;
            for (let c = 0; c < 3; c++) normalised[c] = (rgb[c][i] - IMAGENET_MEAN[c]) / IMAGENET_STD[c];
            const keep = strength * clamp01(at(attention, x, y));
            for (let row = 0; row < 3; row++) {
                let v = at(p[9 + row], x, y);
                for (let col = 0; col < 3; col++) v += at(p[row * 3 + col], x, y) * normalised[col];
                rgb[row][i] += keep * (clamp01(v) - rgb[row][i]);
            }
        }
}

/** The composite and mask the harmonization model expects, at `side` pixels square. */
function harmonizeInput(rgb: Plane[], alpha: Plane, background: Plane[], w: number, h: number, side: number) {
    const image = new Float32Array(3 * side * side);
    for (let c = 0; c < 3; c++) {
        const mixed = rgb[c].map((v, i) => v * alpha[i] + background[c][i] * (1 - alpha[i]));
        const square = toSquare(mixed, w, h, side);
        for (let i = 0; i < square.length; i++)
            image[c * side * side + i] = (square[i] - IMAGENET_MEAN[c]) / IMAGENET_STD[c];
    }
    return { image, mask: toSquare(alpha, w, h, side) };
}

/**
 * Returns the blended subject layer (straight alpha), to be drawn over the scene. With a harmonizer the
 * model sets the colours; without one, they are matched to the scene's statistics.
 */
export async function blendSubject(
    input: BlendInput,
    harmonizer?: { run: Harmonizer; side: number },
): Promise<Uint8ClampedArray<ArrayBuffer>> {
    const { width: w, height: h, settings } = input;
    const n = w * h;
    const height = Math.max(8, input.subjectHeight);
    const [sr, sg, sb, sa] = planes(input.subject, n);
    const background = planes(input.background, n).slice(0, 3);
    let alpha = sa;
    const rgb = cleanEdgeColours([sr, sg, sb], alpha, w, h);

    const inside = new Uint8Array(n);
    for (let i = 0; i < n; i++) inside[i] = alpha[i] > INSIDE_ALPHA ? 1 : 0;
    const outsideDistance = distance(inside, w, h, 0);
    const insideDistance = distance(inside, w, h, 1);
    const ring = new Uint8Array(n);
    for (let i = 0; i < n; i++) ring[i] = !inside[i] && sa[i] < 0.02 && outsideDistance[i] <= RING * height ? 1 : 0;

    if (harmonizer && settings.match > 0) {
        const { image, mask } = harmonizeInput(rgb, alpha, background, w, h, harmonizer.side);
        applyHarmonized(rgb, alpha, w, h, await harmonizer.run(image, mask, harmonizer.side), settings.match);
    } else {
        matchToSurroundings(rgb, inside, ring, background, settings.match);
    }

    // Focus and grain, measured on a window around the subject.
    if (settings.grain > 0) {
        const box = sampleWindow(inside, w, h);
        const sceneLuma = crop(luma(background[0], background[1], background[2]), w, box);
        const subjectLuma = crop(luma(rgb[0], rgb[1], rgb[2]), w, box);
        const solid = crop(insideDistance, w, box).map((d) => (d >= 3 ? 1 : 0));
        const ringBox = crop(ring, w, box);
        // A blurred backdrop far behind the subject says nothing about how sharp the subject should be.
        const groundBox = crop(groundOf(ring, inside, w, h, GROUND_BAND * height), w, box);
        const sceneDetail =
            detail(sceneLuma, box.w, box.h, (i) => groundBox[i] > 0) ??
            detail(sceneLuma, box.w, box.h, (i) => ringBox[i] > 0);
        const sceneNoise = noiseSigma(sceneLuma, box.w, box.h, (i) => ringBox[i] > 0);
        const textured = sceneDetail !== null && sceneDetail > textureFloor(sceneNoise ?? 0);
        const sigma = textured ? settings.grain * focusSigma(subjectLuma, solid, box.w, box.h, sceneDetail) : 0;
        if (sigma >= 0.3) {
            for (let c = 0; c < 3; c++) rgb[c] = gaussian(rgb[c], w, h, sigma);
            alpha = gaussian(alpha, w, h, sigma);
        }
        const softened = sigma >= 0.3 ? gaussian(subjectLuma, box.w, box.h, sigma) : subjectLuma;
        const subjectNoise = noiseSigma(softened, box.w, box.h, (i) => solid[i] > 0);
        if (sceneNoise !== null && subjectNoise !== null) {
            const add = Math.min(
                MAX_GRAIN,
                settings.grain * Math.sqrt(Math.max(0, sceneNoise ** 2 - subjectNoise ** 2)),
            );
            if (add > 0.002) {
                const random = mulberry32(input.seed);
                const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
                for (let i = 0; i < n; i++) {
                    if (alpha[i] === 0) continue;
                    // Mostly brightness grain, with a little colour, as a camera sensor gives.
                    const shared = gauss() * add;
                    for (let c = 0; c < 3; c++) rgb[c][i] = clamp01(rgb[c][i] + shared + gauss() * add * 0.3);
                }
            }
        }
    }

    // Edge correction: the colour step across the edge, spread smoothly inward and faded with depth.
    if (settings.edges > 0) {
        const fixed = new Uint8Array(n);
        for (let i = 0; i < n; i++) fixed[i] = inside[i] && insideDistance[i] <= 1.5 ? 1 : 0;
        const softScene = background.map((channel) => gaussian(channel, w, h, 2));
        const reach = EDGE_REACH * height;
        for (let c = 0; c < 3; c++) {
            // Subject colour near the edge, averaged over solid pixels only.
            const solidWeight = Float32Array.from(inside);
            const weighted = gaussian(
                rgb[c].map((v, i) => v * inside[i]),
                w,
                h,
                2,
            );
            const weights = gaussian(solidWeight, w, h, 2);
            const step = new Float32Array(n);
            for (let i = 0; i < n; i++) {
                if (!fixed[i]) continue;
                const subjectColour = weighted[i] / Math.max(weights[i], 1e-4);
                step[i] = Math.max(-EDGE_CLAMP, Math.min(EDGE_CLAMP, softScene[c][i] - subjectColour));
            }
            const field = membrane(step, fixed, w, h);
            for (let i = 0; i < n; i++) {
                if (alpha[i] === 0) continue;
                const fade = Math.exp(-insideDistance[i] / reach);
                rgb[c][i] = clamp01(rgb[c][i] + settings.edges * fade * field[i]);
            }
        }
    }

    // Light wrap: the scene's blurred light spills a little over the subject's edge.
    if (settings.wrap > 0) {
        const radius = WRAP_RADIUS * height;
        const spread = gaussian(Float32Array.from(inside), w, h, radius);
        const light = background.map((channel) => gaussian(channel, w, h, radius));
        for (let i = 0; i < n; i++) {
            if (alpha[i] === 0) continue;
            const amount = settings.wrap * WRAP_MAX * clamp01(2 * (1 - spread[i]));
            for (let c = 0; c < 3; c++) rgb[c][i] += amount * (light[c][i] - rgb[c][i]);
        }
    }

    const out = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) {
        out[i * 4] = rgb[0][i] * 255;
        out[i * 4 + 1] = rgb[1][i] * 255;
        out[i * 4 + 2] = rgb[2][i] * 255;
        out[i * 4 + 3] = alpha[i] * 255;
    }
    return out;
}
