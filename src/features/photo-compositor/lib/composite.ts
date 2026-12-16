/** Where the subject sits on the background, in background pixels. */
export interface Placement {
    /** Centre of the subject. */
    x: number;
    y: number;
    /** Drawn subject height as a share of the background height. */
    scale: number;
    /** Degrees, clockwise. */
    rotation: number;
    flip: boolean;
}

/** How the subject blends in, each from 0 to 1. */
export interface Look {
    match: number;
    feather: number;
    shadow: number;
}

export interface Size {
    width: number;
    height: number;
}

export interface Point {
    x: number;
    y: number;
}

export interface LabStats {
    mean: [number, number, number];
    std: [number, number, number];
}

const SAMPLE_LIMIT = 65_536;
/** Keeps a strong colour cast or a flat background from distorting the subject. */
const RATIO_RANGE: [number, number] = [0.6, 1.6];

const toLinear = Array.from({ length: 256 }, (_, i) => {
    const c = i / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

const WHITE = [0.95047, 1, 1.08883];
const labF = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
const labFInverse = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
const toSrgb = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055);

function rgbToLab(r: number, g: number, b: number, out: number[]) {
    const lr = toLinear[r],
        lg = toLinear[g],
        lb = toLinear[b];
    const x = labF((0.4124 * lr + 0.3576 * lg + 0.1805 * lb) / WHITE[0]);
    const y = labF(0.2126 * lr + 0.7152 * lg + 0.0722 * lb);
    const z = labF((0.0193 * lr + 0.1192 * lg + 0.9505 * lb) / WHITE[2]);
    out[0] = 116 * y - 16;
    out[1] = 500 * (x - y);
    out[2] = 200 * (y - z);
}

function labToRgb(l: number, a: number, bb: number, out: Uint8ClampedArray, at: number) {
    const fy = (l + 16) / 116;
    const x = WHITE[0] * labFInverse(fy + a / 500);
    const y = labFInverse(fy);
    const z = WHITE[2] * labFInverse(fy - bb / 200);
    out[at] = toSrgb(3.2406 * x - 1.5372 * y - 0.4986 * z);
    out[at + 1] = toSrgb(-0.9689 * x + 1.8758 * y + 0.0415 * z);
    out[at + 2] = toSrgb(0.0557 * x - 0.204 * y + 1.057 * z);
}

/** Lab mean and spread of a picture; with `useAlpha`, transparent pixels count less or not at all. */
export function labStats(rgba: Uint8ClampedArray, useAlpha: boolean): LabStats {
    const pixels = rgba.length / 4;
    const step = Math.max(1, Math.floor(pixels / SAMPLE_LIMIT));
    const sum = [0, 0, 0],
        squares = [0, 0, 0],
        lab = [0, 0, 0];
    let weight = 0;
    for (let p = 0; p < pixels; p += step) {
        const i = p * 4;
        const w = useAlpha ? rgba[i + 3] / 255 : 1;
        if (w === 0) continue;
        rgbToLab(rgba[i], rgba[i + 1], rgba[i + 2], lab);
        for (let c = 0; c < 3; c++) {
            sum[c] += w * lab[c];
            squares[c] += w * lab[c] * lab[c];
        }
        weight += w;
    }
    const mean = sum.map((s) => s / Math.max(weight, 1e-9)) as LabStats['mean'];
    const std = squares.map((s, c) =>
        Math.sqrt(Math.max(s / Math.max(weight, 1e-9) - mean[c] ** 2, 0)),
    ) as LabStats['std'];
    return { mean, std };
}

/**
 * Moves the subject's colours toward the background's (Reinhard transfer in Lab), blended by `strength`.
 * Alpha is kept as it is.
 */
export function matchColours(rgba: Uint8ClampedArray, from: LabStats, to: LabStats, strength: number) {
    const out = new Uint8ClampedArray(rgba);
    if (strength <= 0) return out;
    const ratio = from.std.map((s, c) =>
        Math.min(RATIO_RANGE[1], Math.max(RATIO_RANGE[0], to.std[c] / Math.max(s, 1e-6))),
    );
    const lab = [0, 0, 0];
    for (let i = 0; i < rgba.length; i += 4) {
        if (rgba[i + 3] === 0) continue;
        rgbToLab(rgba[i], rgba[i + 1], rgba[i + 2], lab);
        for (let c = 0; c < 3; c++) {
            const moved = (lab[c] - from.mean[c]) * ratio[c] + to.mean[c];
            lab[c] += strength * (moved - lab[c]);
        }
        labToRgb(lab[0], lab[1], lab[2], out, i);
    }
    return out;
}

/** Drawn size of the subject on the background. */
export function drawnSize(subject: Size, background: Size, scale: number): Size {
    const height = scale * background.height;
    return { width: (height * subject.width) / subject.height, height };
}

/** The point in the subject's own frame (origin at its centre, before rotation). */
function toLocal(point: Point, placement: Placement): Point {
    const angle = (placement.rotation * Math.PI) / 180;
    const dx = point.x - placement.x;
    const dy = point.y - placement.y;
    return {
        x: dx * Math.cos(angle) + dy * Math.sin(angle),
        y: -dx * Math.sin(angle) + dy * Math.cos(angle),
    };
}

/** Background coordinates of a point given in the subject's own frame. */
export function toWorld(local: Point, placement: Placement): Point {
    const angle = (placement.rotation * Math.PI) / 180;
    return {
        x: placement.x + local.x * Math.cos(angle) - local.y * Math.sin(angle),
        y: placement.y + local.x * Math.sin(angle) + local.y * Math.cos(angle),
    };
}

/** Where the subject stands: the middle of its bottom edge, in background coordinates. */
export function footOf(placement: Placement, size: Size): Point {
    return toWorld({ x: 0, y: size.height / 2 }, placement);
}

/** A new size with the subject's foot kept in place, so resizing does not lift it off the ground. */
export function resize(placement: Placement, subject: Size, background: Size, scale: number): Placement {
    const foot = footOf(placement, drawnSize(subject, background, placement.scale));
    const next = { ...placement, scale };
    const moved = footOf(next, drawnSize(subject, background, scale));
    return { ...next, x: placement.x + foot.x - moved.x, y: placement.y + foot.y - moved.y };
}

/** Which part of the placed subject a point falls on. The resize handle is the bottom-right corner. */
export function hitTest(point: Point, placement: Placement, size: Size, handleRadius: number) {
    const local = toLocal(point, placement);
    const corner = { x: size.width / 2, y: size.height / 2 };
    if (Math.hypot(local.x - corner.x, local.y - corner.y) <= handleRadius) return 'handle';
    if (Math.abs(local.x) <= size.width / 2 && Math.abs(local.y) <= size.height / 2) return 'body';
    return null;
}

export interface Layers {
    background: CanvasImageSource & Size;
    /** The colour-matched, feathered cut-out. */
    subject: CanvasImageSource & Size;
    /** The cut-out's shape in black, for the shadow. */
    silhouette: CanvasImageSource;
}

const SHADOW_OPACITY = 0.55;
const SHADOW_FLATTEN = 0.12;

/** Paints background, contact shadow and subject onto a canvas sized `outScale` times the background. */
export function drawComposite(
    ctx: CanvasRenderingContext2D,
    layers: Layers,
    placement: Placement,
    look: Look,
    outScale: number,
) {
    const { background, subject, silhouette } = layers;
    const size = drawnSize(subject, background, placement.scale);
    ctx.save();
    ctx.setTransform(outScale, 0, 0, outScale, 0, 0);
    ctx.drawImage(background, 0, 0, background.width, background.height);

    if (look.shadow > 0) {
        // A flattened copy of the shape under the base of the subject reads as a contact shadow.
        const foot = toWorld({ x: 0, y: size.height / 2 }, placement);
        ctx.save();
        ctx.globalAlpha = SHADOW_OPACITY * look.shadow;
        ctx.filter = `blur(${Math.max(1, size.height * 0.02 * outScale)}px)`;
        ctx.translate(foot.x, foot.y);
        ctx.scale(placement.flip ? -1 : 1, SHADOW_FLATTEN);
        ctx.drawImage(silhouette, -size.width / 2, -size.height / 2, size.width, size.height);
        ctx.restore();
    }

    ctx.translate(placement.x, placement.y);
    ctx.rotate((placement.rotation * Math.PI) / 180);
    ctx.scale(placement.flip ? -1 : 1, 1);
    ctx.drawImage(subject, -size.width / 2, -size.height / 2, size.width, size.height);
    ctx.restore();
}

/** Largest output the slowest common browser canvas (Safari, 16.7 MP) can hold. */
export const MAX_OUTPUT_PIXELS = 16_777_216;

export function outputScale(background: Size) {
    return Math.min(1, Math.sqrt(MAX_OUTPUT_PIXELS / (background.width * background.height)));
}

/** A first placement: standing on the lower part of the background, at most 80 % of its height. */
export function defaultPlacement(subject: Size, background: Size): Placement {
    const byHeight = 0.8;
    const byWidth = (0.9 * background.width * subject.height) / (subject.width * background.height);
    const scale = Math.min(byHeight, byWidth);
    const height = scale * background.height;
    return {
        x: background.width / 2,
        y: background.height - height / 2 - background.height * 0.04,
        scale,
        rotation: 0,
        flip: false,
    };
}
