import { centreOf, distance, MESH, pointAt, type Point } from '@/lib/face-landmarks/mesh';

/**
 * The square LivePortrait looks at: centred on the face, turned so the eyes sit level, 2.3 times the
 * face's size. Ported from LivePortrait's crop.py (MIT), with MediaPipe points in place of InsightFace's.
 */
export interface FaceSquare {
    /** The square's middle, in the photo's pixels. */
    centre: Point;
    /** The square's side, in the photo's pixels. */
    side: number;
    /** Unit vector along the square's rows (from the person's right eye to the left). */
    across: Point;
    /** Unit vector along its columns (from the eyes down to the mouth). */
    down: Point;
}

const CROP_SCALE = 2.3;
const CROP_SHIFT_DOWN = -0.125;

/** The points LivePortrait's crop is fitted to: the face's edge, the eye corners and lids, the lip centre. */
const FIT_POINTS = [...MESH.faceOval, 33, 159, 133, 145, 263, 386, 362, 374, 13, 14];

export function faceSquare(points: Float32Array): FaceSquare {
    const eyes = centreOf(points, [33, 159, 133, 145, 263, 386, 362, 374]);
    const lips = centreOf(points, [13, 14]);
    const length = distance(eyes, lips);
    const down = length > 1e-3 ? { x: (lips.x - eyes.x) / length, y: (lips.y - eyes.y) / length } : { x: 0, y: 1 };
    const across = { x: down.y, y: -down.x };

    let minA = Infinity;
    let maxA = -Infinity;
    let minD = Infinity;
    let maxD = -Infinity;
    for (const index of FIT_POINTS) {
        const { x, y } = pointAt(points, index);
        const a = x * across.x + y * across.y;
        const d = x * down.x + y * down.y;
        minA = Math.min(minA, a);
        maxA = Math.max(maxA, a);
        minD = Math.min(minD, d);
        maxD = Math.max(maxD, d);
    }
    const side = Math.max(maxA - minA, maxD - minD) * CROP_SCALE;
    const midA = (minA + maxA) / 2;
    const midD = (minD + maxD) / 2 + CROP_SHIFT_DOWN * side;
    return {
        centre: { x: across.x * midA + down.x * midD, y: across.y * midA + down.y * midD },
        side,
        across,
        down,
    };
}

/** The canvas transform [a, b, c, d, e, f] that draws the photo into a `size` square of the face. */
export function photoToSquare({ centre, side, across, down }: FaceSquare, size: number) {
    const s = size / side;
    return [
        s * across.x,
        s * down.x,
        s * across.y,
        s * down.y,
        size / 2 - s * (across.x * centre.x + across.y * centre.y),
        size / 2 - s * (down.x * centre.x + down.y * centre.y),
    ] as const;
}

/** The canvas transform that draws a `size` square of the face back onto the photo. */
export function squareToPhoto({ centre, side, across, down }: FaceSquare, size: number) {
    const k = side / size;
    return [
        k * across.x,
        k * across.y,
        k * down.x,
        k * down.y,
        centre.x - k * (size / 2) * (across.x + down.x),
        centre.y - k * (size / 2) * (across.y + down.y),
    ] as const;
}

/** The gap between the lids against the eye's width, MediaPipe's points. */
function lidGap(points: Float32Array, top: number, bottom: number, inner: number, outer: number): number {
    return (
        distance(pointAt(points, top), pointAt(points, bottom)) /
        (distance(pointAt(points, inner), pointAt(points, outer)) || 1)
    );
}

/**
 * How open the eyes are on the scale LivePortrait's eye model was trained on (its 203-point model's ratio).
 * Fitted on 84 eyes, from shut to wide open: MediaPipe's lids never quite meet, so its ratio reads about
 * 0.1 on a shut eye where LivePortrait's reads 0.01. The more closed eye stands for both, because
 * MediaPipe often reads one shut eye of a pair as half open.
 */
export function sourceEyeRatio(points: Float32Array): number {
    const gap = Math.min(lidGap(points, 159, 145, 33, 133), lidGap(points, 386, 374, 362, 263));
    return Math.max(0, 1.667 * (gap - 0.125));
}
