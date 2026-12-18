// Turns the faces found in each frame into a steady virtual camera: one crop per frame, all the same shape.

import type { Region } from '@/features/face-anonymizer/lib/tracking';

export interface Size {
    width: number;
    height: number;
}

export type Crop = Region;

export interface Framing {
    /** Output width divided by output height. */
    aspect: number;
    /** Crop height in face heights. Smaller is closer. */
    faceHeights: number;
    /** Frame everyone found, or only the largest face. */
    follow: 'everyone' | 'main';
    /** How long the camera takes to settle on a new spot, in seconds. */
    settle: number;
    /** How far the crop may zoom in, as a share of the widest crop. */
    maxZoom: number;
}

/** Where the camera wants to be: centre and crop height. */
interface Aim {
    cx: number;
    cy: number;
    h: number;
}

/** Faces sit this far down the crop, which leaves room above the head the way a camera operator would. */
const EYE_LINE = 0.4;
/** Space kept beside the outermost faces, in face heights. */
const SIDE_ROOM = 0.9;
/** The camera ignores moves smaller than this share of the crop height, so it holds still while people fidget. */
const DEAD_ZONE = 0.06;
/** Zoom changes under this ratio are ignored for the same reason. */
const ZOOM_DEAD_ZONE = 0.1;
/** With nobody in view for this long the camera goes back to the whole frame. */
const RELEASE_SECONDS = 1.5;

/** The largest crop of the output shape that fits in the frame. */
export function widestCrop(frame: Size, aspect: number): Size {
    return frame.width / frame.height > aspect
        ? { width: frame.height * aspect, height: frame.height }
        : { width: frame.width, height: frame.width / aspect };
}

function aimAt(faces: Region[], frame: Size, framing: Framing): Aim | null {
    if (faces.length === 0) return null;
    const picked =
        framing.follow === 'main'
            ? [faces.reduce((big, face) => (face.width * face.height > big.width * big.height ? face : big))]
            : faces;
    const left = Math.min(...picked.map((f) => f.x));
    const top = Math.min(...picked.map((f) => f.y));
    const right = Math.max(...picked.map((f) => f.x + f.width));
    const bottom = Math.max(...picked.map((f) => f.y + f.height));
    const face = Math.max(...picked.map((f) => f.height));

    const widest = widestCrop(frame, framing.aspect).height;
    const h = Math.min(
        widest,
        Math.max(
            widest / framing.maxZoom,
            face * framing.faceHeights,
            (right - left + 2 * SIDE_ROOM * face) / framing.aspect,
            // Room above the top face and below the bottom one, with the faces' middle on the eye line.
            (bottom - top) / (2 * EYE_LINE) + face,
        ),
    );
    const cy = (top + bottom) / 2 + h * (0.5 - EYE_LINE);
    return { cx: (left + right) / 2, cy, h };
}

/** Frames with nobody in view keep the last aim for a moment, then widen to the whole frame. */
function fillGaps(aims: (Aim | null)[], whole: Aim, release: number): Aim[] {
    const seen = aims.flatMap((aim, i) => (aim ? [i] : []));
    return aims.map((aim, i) => {
        if (aim) return aim;
        const before = seen.findLast((j) => j < i);
        const after = seen.find((j) => j > i);
        if (before !== undefined && i - before <= release) return aims[before]!;
        if (after !== undefined && after - i <= release && before === undefined) return aims[after]!;
        return whole;
    });
}

/** Holds the aim until the target leaves a small zone around it, then follows only by the overshoot. */
function deadZone(aims: Aim[]): Aim[] {
    let held = aims[0];
    return aims.map((aim) => {
        const room = DEAD_ZONE * held.h;
        const follow = (from: number, to: number) =>
            to - from > room ? to - room : from - to > room ? to + room : from;
        const ratio = aim.h / held.h;
        const h = ratio > 1 + ZOOM_DEAD_ZONE || ratio < 1 / (1 + ZOOM_DEAD_ZONE) ? aim.h : held.h;
        held = { cx: follow(held.cx, aim.cx), cy: follow(held.cy, aim.cy), h };
        return held;
    });
}

/**
 * Exponential smoothing run forward and back, twice, so the camera eases in and out with no lag. The ends are
 * padded with a point reflection, so a subject still moving when the clip starts or stops is not left behind.
 */
function smooth(values: number[], alpha: number): number[] {
    const pad = Math.min(values.length - 1, Math.ceil(4 / alpha));
    const last = values.length - 1;
    let out = [
        ...values
            .slice(1, pad + 1)
            .map((v) => 2 * values[0] - v)
            .reverse(),
        ...values,
        ...values
            .slice(last - pad, last)
            .map((v) => 2 * values[last] - v)
            .reverse(),
    ];
    for (let pass = 0; pass < 2; pass++) {
        const forward = [...out];
        for (let i = 1; i < forward.length; i++) forward[i] += (forward[i - 1] - forward[i]) * (1 - alpha);
        const back = [...forward];
        for (let i = back.length - 2; i >= 0; i--) back[i] += (back[i + 1] - back[i]) * (1 - alpha);
        out = back;
    }
    return out.slice(pad, pad + values.length);
}

/** A frame differs this much from its neighbours, as a mean of 0 to 255 grey levels, before it counts as a cut. */
export const CUT_LEVEL = 20;
/** And this many times more than the frames around it, so fast motion is not taken for a cut. */
const CUT_CONTRAST = 3;
const CUT_WINDOW = 5;

/**
 * Frames that start a new shot, from how much each frame differs from the one before (`diffs[0]` is unused).
 * The camera jumps at a cut instead of panning across it.
 */
export function findCuts(diffs: number[]): number[] {
    const cuts: number[] = [];
    for (let i = 1; i < diffs.length; i++) {
        const around = [...diffs.slice(Math.max(1, i - CUT_WINDOW), i), ...diffs.slice(i + 1, i + 1 + CUT_WINDOW)].sort(
            (a, b) => a - b,
        );
        const typical = around.length > 0 ? around[Math.floor(around.length / 2)] : 0;
        if (diffs[i] > CUT_LEVEL && diffs[i] > CUT_CONTRAST * typical) cuts.push(i);
    }
    return cuts;
}

/** The camera for one shot. */
function shotPath(faces: Region[][], frame: Size, fps: number, framing: Framing): Crop[] {
    const widest = widestCrop(frame, framing.aspect);
    const whole: Aim = { cx: frame.width / 2, cy: frame.height / 2, h: widest.height };
    const aims = deadZone(
        fillGaps(
            faces.map((found) => aimAt(found, frame, framing)),
            whole,
            Math.round(RELEASE_SECONDS * fps),
        ),
    );

    const alpha = 1 - Math.exp(-1 / Math.max(1, framing.settle * fps));
    const cx = smooth(
        aims.map((a) => a.cx),
        alpha,
    );
    const cy = smooth(
        aims.map((a) => a.cy),
        alpha,
    );
    // Zoom is smoothed as a ratio, so zooming in and out feel the same speed.
    const logH = smooth(
        aims.map((a) => Math.log(a.h)),
        alpha,
    );

    return cx.map((x, i) => {
        const height = Math.min(widest.height, Math.exp(logH[i]));
        const width = height * framing.aspect;
        return {
            x: Math.min(Math.max(0, x - width / 2), frame.width - width),
            y: Math.min(Math.max(0, cy[i] - height / 2), frame.height - height),
            width,
            height,
        };
    });
}

/** One crop per frame, inside the frame and of the output shape. Each shot between `cuts` is framed on its own. */
export function cameraPath(faces: Region[][], frame: Size, fps: number, framing: Framing, cuts: number[] = []): Crop[] {
    const bounds = [0, ...cuts.filter((cut) => cut > 0 && cut < faces.length), faces.length];
    return bounds
        .slice(1)
        .flatMap((end, i) => (end > bounds[i] ? shotPath(faces.slice(bounds[i], end), frame, fps, framing) : []));
}

/** Output pixels: the widest crop at the source's own detail, capped at 1080p, in even numbers for the encoder. */
export function outputSize(frame: Size, aspect: number, longSide = 1920): Size {
    const widest = widestCrop(frame, aspect);
    const scale = Math.min(1, longSide / Math.max(widest.width, widest.height));
    const even = (value: number) => Math.max(2, Math.floor((value * scale) / 2) * 2);
    return { width: even(widest.width), height: even(widest.height) };
}
