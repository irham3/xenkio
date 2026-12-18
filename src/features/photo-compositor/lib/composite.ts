import { castOf, exposureOf } from './cast';
import type { Light } from './light';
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

/** How the subject blends in, each from 0 to 1. The shadow settings are null to follow the scene's light. */
export interface Look {
    match: number;
    feather: number;
    /** How dark the shadow is. */
    shadow: number | null;
    /** Degrees on the picture the cast shadow falls toward: 0 up, 90 right, 180 down. */
    shadowAngle: number | null;
    /** Cast shadow length as a share of the subject's height. */
    shadowLength: number | null;
    shadowSoftness: number | null;
    /** Melt the edge colours into the scene. */
    edges: number;
    /** Let the scene's light spill over the edge. */
    wrap: number;
    /** Match the scene's focus and grain. */
    grain: number;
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
 * Gives the subject the background's light (a bounded Reinhard transfer in Lab), blended by `strength`.
 * Alpha is kept as it is.
 */
export function matchColours(rgba: Uint8ClampedArray, from: LabStats, to: LabStats, strength: number) {
    const out = new Uint8ClampedArray(rgba);
    if (strength <= 0) return out;
    // Contrast follows the scene within bounds; colour spread only halfway, so the subject keeps its own colours.
    const ratio = from.std.map((s, c) => {
        const raw = Math.min(RATIO_RANGE[1], Math.max(RATIO_RANGE[0], to.std[c] / Math.max(s, 1e-6)));
        return c === 0 ? raw : Math.sqrt(raw);
    });
    const [castA, castB] = castOf(to.mean[1] - from.mean[1], to.mean[2] - from.mean[2]);
    const centre = [from.mean[0] + exposureOf(to.mean[0] - from.mean[0]), from.mean[1] + castA, from.mean[2] + castB];
    const lab = [0, 0, 0];
    for (let i = 0; i < rgba.length; i += 4) {
        if (rgba[i + 3] === 0) continue;
        rgbToLab(rgba[i], rgba[i + 1], rgba[i + 2], lab);
        for (let c = 0; c < 3; c++) {
            const moved = (lab[c] - from.mean[c]) * ratio[c] + centre[c];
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

/** Where the subject touches the ground, as shares of the cut-out's width and height. */
export interface Feet {
    left: number;
    right: number;
    bottom: number;
}

export interface Layers {
    background: CanvasImageSource & Size;
    /** The cut-out with a quick global colour match, for the preview while it moves. */
    subject: CanvasImageSource & Size;
    /** The cut-out's shape filled with the scene's shadow colour. */
    silhouette: CanvasImageSource;
    feet: Feet;
    /** The scene's light, guessed from the background; the shadow follows it unless the look overrides it. */
    light: Light;
}

/** The shadow the look asks for, with each unset part taken from the scene's light. */
export function shadowOf(look: Look, light: Light) {
    return {
        strength: look.shadow ?? light.strength,
        angle: look.shadowAngle ?? light.angle,
        length: look.shadowLength ?? light.length,
        softness: look.shadowSoftness ?? light.softness,
    };
}

/** A blended subject drawn in place of the quick one, in background coordinates. */
export interface Patch {
    image: CanvasImageSource;
    x: number;
    y: number;
    width: number;
    height: number;
}

const CONTACT_OPACITY = 0.75;
const CONTACT_HEIGHT = 0.022;
const CAST_OPACITY = 0.55;
/** The ground recedes, so a shadow running away from or toward the camera looks this much shorter. */
const GROUND_DEPTH = 0.5;
/** A shadow running straight sideways still keeps a little depth, or it would collapse to a line. */
const MIN_DEPTH = 0.06;

/** Ground point under the middle of the feet, in background coordinates. */
export function groundOf(placement: Placement, size: Size, feet: Feet): Point {
    const middle = (feet.left + feet.right) / 2 - 0.5;
    return toWorld(
        { x: (placement.flip ? -middle : middle) * size.width, y: (feet.bottom - 0.5) * size.height },
        placement,
    );
}

/**
 * Two shadows under the subject, multiplied onto the scene in its own shadow colour: a tight dark
 * one where the feet touch the ground, and a soft one cast along the ground away from the light.
 */
export function drawShadow(ctx: CanvasRenderingContext2D, layers: Layers, placement: Placement, look: Look) {
    const { strength, angle, length, softness } = shadowOf(look, layers.light);
    if (strength <= 0) return;
    const { subject, background, silhouette, feet } = layers;
    const size = drawnSize(subject, background, placement.scale);
    const ground = groundOf(placement, size, feet);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';

    ctx.save();
    // Soft light gives a fainter, blurrier cast shadow; the contact shadow stays.
    ctx.globalAlpha = CAST_OPACITY * strength * (1 - 0.45 * softness);
    ctx.filter = `blur(${Math.max(1, size.height * (0.004 + 0.025 * softness))}px)`;
    ctx.translate(ground.x, ground.y);
    // A point at height h above the feet lands h × length along the shadow's direction on the ground.
    const radians = (angle * Math.PI) / 180;
    const across = Math.sin(radians);
    const depth = Math.cos(radians) * length * GROUND_DEPTH;
    const minDepth = MIN_DEPTH * length;
    ctx.transform(1, 0, -across * length, Math.abs(depth) < minDepth ? Math.sign(depth || 1) * minDepth : depth, 0, 0);
    ctx.scale(placement.flip ? -1 : 1, 1);
    const middle = ((feet.left + feet.right) / 2) * size.width;
    ctx.drawImage(silhouette, -middle, -feet.bottom * size.height, size.width, size.height);
    ctx.restore();

    ctx.globalAlpha = CONTACT_OPACITY * strength;
    ctx.filter = `blur(${Math.max(1, size.height * 0.006)}px)`;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    const halfWidth = Math.max(2, ((feet.right - feet.left) * size.width * 1.1) / 2);
    ctx.ellipse(ground.x, ground.y, halfWidth, Math.max(1, CONTACT_HEIGHT * size.height), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

/** Paints background, shadows and subject onto a canvas sized `outScale` times the background. */
export function drawComposite(
    ctx: CanvasRenderingContext2D,
    layers: Layers,
    placement: Placement,
    look: Look,
    outScale: number,
    patch?: Patch | null,
) {
    const { background, subject } = layers;
    ctx.save();
    ctx.setTransform(outScale, 0, 0, outScale, 0, 0);
    ctx.drawImage(background, 0, 0, background.width, background.height);
    drawShadow(ctx, layers, placement, look);

    if (patch) {
        ctx.drawImage(patch.image, patch.x, patch.y, patch.width, patch.height);
    } else {
        const size = drawnSize(subject, background, placement.scale);
        ctx.translate(placement.x, placement.y);
        ctx.rotate((placement.rotation * Math.PI) / 180);
        ctx.scale(placement.flip ? -1 : 1, 1);
        ctx.drawImage(subject, -size.width / 2, -size.height / 2, size.width, size.height);
    }
    ctx.restore();
}

/** Largest output the slowest common browser canvas (Safari, 16.7 MP) can hold. */
export const MAX_OUTPUT_PIXELS = 16_777_216;

export function outputScale(background: Size) {
    return Math.min(1, Math.sqrt(MAX_OUTPUT_PIXELS / (background.width * background.height)));
}

/** A first placement: standing on the lower part of the background, at most 80 % of its height. */
export function defaultPlacement(subject: Size, background: Size, share = 1): Placement {
    // `share`: the subject's height in its own photo. It keeps about the size it had there.
    const byHeight = 0.8 * Math.max(0.35, share);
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

/**
 * For a subject taken with the camera guide: the second photo has the same frame as the first, so its
 * cut-out (as large as the photo) covers the background exactly.
 */
export function alignedPlacement(
    background: Size,
    frame: { x: number; y: number; width: number; height: number },
): Placement {
    // The subject's photo has the background's frame, so its trimmed part goes back where it was.
    return {
        x: (frame.x + frame.width / 2) * background.width,
        y: (frame.y + frame.height / 2) * background.height,
        scale: frame.height,
        rotation: 0,
        flip: false,
    };
}
