import { centreOf, distance, MESH, pointAt, type Point } from '@/lib/face-landmarks/mesh';
import type { Pixels } from '@/lib/face-landmarks/warp';

export type Part = 'eyes' | 'mouth' | 'face';

export const PART_LABELS: Record<Part, string> = {
    eyes: 'Eyes',
    mouth: 'Mouth',
    face: 'Whole face',
};

/** Below this, the gap between the lids against the eye's width, an eye counts as closed. */
const CLOSED_EYE = 0.16;

/** How open the eyes are: the gap between the lids divided by the eye's width, the smaller eye counted. */
function eyeOpenness(points: Float32Array): number {
    const eye = (top: number, bottom: number, inner: number, outer: number) =>
        distance(pointAt(points, top), pointAt(points, bottom)) /
        (distance(pointAt(points, inner), pointAt(points, outer)) || 1);
    return Math.min(eye(159, 145, 33, 133), eye(386, 374, 362, 263));
}

export const eyesClosed = (points: Float32Array): boolean => eyeOpenness(points) < CLOSED_EYE;

interface Region {
    /** Points whose hull, grown by `grow`, is the patch that is copied. */
    outline: number[][];
    grow: number;
    /** Points that line the two faces up. */
    align: readonly number[];
}

const REGIONS: Record<Part, Region> = {
    eyes: {
        outline: [
            [...MESH.rightEyeUpper, ...MESH.rightEyeLower, ...MESH.rightBrow],
            [...MESH.leftEyeUpper, ...MESH.leftEyeLower, ...MESH.leftBrow],
        ],
        grow: 1.25,
        align: [...MESH.rightEyeUpper, ...MESH.leftEyeUpper, ...MESH.rightBrow, ...MESH.leftBrow, ...MESH.noseBridge],
    },
    mouth: {
        outline: [[...MESH.lipsOuter]],
        grow: 1.45,
        align: [...MESH.lipsOuter, ...MESH.aroundMouth, ...MESH.noseBridge.slice(-3)],
    },
    face: {
        outline: [
            [...MESH.rightEyeUpper, ...MESH.leftEyeUpper, ...MESH.rightBrow, ...MESH.leftBrow, ...MESH.lipsOuter, 152],
        ],
        grow: 1.12,
        align: [...MESH.faceOval, ...MESH.noseBridge, ...MESH.rightEyeUpper, ...MESH.leftEyeUpper],
    },
};

/** The outline of a set of points (Andrew's monotone chain). */
export function convexHull(points: Point[]): Point[] {
    const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
    if (sorted.length < 3) return sorted;
    const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const half = (list: Point[]) => {
        const chain: Point[] = [];
        for (const point of list) {
            while (chain.length >= 2 && cross(chain[chain.length - 2], chain[chain.length - 1], point) <= 0)
                chain.pop();
            chain.push(point);
        }
        chain.pop();
        return chain;
    };
    return [...half(sorted), ...half([...sorted].reverse())];
}

function grown(hull: Point[], factor: number): Point[] {
    const centre = hull.reduce((sum, { x, y }) => ({ x: sum.x + x / hull.length, y: sum.y + y / hull.length }), {
        x: 0,
        y: 0,
    });
    return hull.map(({ x, y }) => ({ x: centre.x + (x - centre.x) * factor, y: centre.y + (y - centre.y) * factor }));
}

function inside(polygon: Point[], x: number, y: number): boolean {
    let within = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const a = polygon[i];
        const b = polygon[j];
        if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) within = !within;
    }
    return within;
}

/** An affine map [a, b, c, d, e, f]: (x, y) to (a x + b y + c, d x + e y + f). */
export type Affine = [number, number, number, number, number, number];

/** The affine map that best takes each `from` point to its `to` point (least squares). */
export function fitAffine(from: Point[], to: Point[]): Affine {
    let sxx = 0;
    let sxy = 0;
    let syy = 0;
    let sx = 0;
    let sy = 0;
    const n = from.length;
    const right = [0, 0, 0, 0, 0, 0];
    from.forEach(({ x, y }, index) => {
        const { x: u, y: v } = to[index];
        sxx += x * x;
        sxy += x * y;
        syy += y * y;
        sx += x;
        sy += y;
        right[0] += x * u;
        right[1] += y * u;
        right[2] += u;
        right[3] += x * v;
        right[4] += y * v;
        right[5] += v;
    });
    // Solve [[sxx sxy sx] [sxy syy sy] [sx sy n]] p = r for u and for v, by Cramer's rule.
    const det3 = (m: number[]) =>
        m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
    const matrix = [sxx, sxy, sx, sxy, syy, sy, sx, sy, n];
    const det = det3(matrix) || 1e-9;
    const solve = (r: number[]) =>
        [0, 1, 2].map((column) => {
            const replaced = [...matrix];
            for (let row = 0; row < 3; row++) replaced[row * 3 + column] = r[row];
            return det3(replaced) / det;
        });
    const [a, b, c] = solve(right.slice(0, 3));
    const [d, e, f] = solve(right.slice(3));
    return [a, b, c, d, e, f];
}

/** Softens a mask with three box blurs, close to a Gaussian. */
function feather(mask: Float32Array, width: number, height: number, radius: number) {
    const r = Math.max(1, Math.round(radius));
    const line = new Float32Array(Math.max(width, height));
    const pass = (length: number, count: number, at: (line: number, index: number) => number) => {
        for (let l = 0; l < count; l++) {
            let sum = 0;
            for (let i = -r; i <= r; i++) sum += mask[at(l, Math.min(length - 1, Math.max(0, i)))];
            for (let i = 0; i < length; i++) {
                line[i] = sum / (2 * r + 1);
                sum += mask[at(l, Math.min(length - 1, i + r + 1))] - mask[at(l, Math.max(0, i - r))];
            }
            for (let i = 0; i < length; i++) mask[at(l, i)] = line[i];
        }
    };
    for (let round = 0; round < 3; round++) {
        pass(width, height, (row, column) => row * width + column);
        pass(height, width, (column, row) => row * width + column);
    }
}

function sampleInto(source: Pixels, x: number, y: number, out: Float32Array) {
    const { width, height, data } = source;
    const fx = Math.min(Math.max(x, 0), width - 1);
    const fy = Math.min(Math.max(y, 0), height - 1);
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(x0 + 1, width - 1);
    const y1 = Math.min(y0 + 1, height - 1);
    const tx = fx - x0;
    const ty = fy - y0;
    for (let channel = 0; channel < 3; channel++) {
        const at = (px: number, py: number) => data[(py * width + px) * 4 + channel];
        const top = at(x0, y0) + (at(x1, y0) - at(x0, y0)) * tx;
        const bottom = at(x0, y1) + (at(x1, y1) - at(x0, y1)) * tx;
        out[channel] = top + (bottom - top) * ty;
    }
}

export interface Swap {
    /** The face to fix, its points in `target`'s pixels. */
    target: Float32Array;
    /** The same face in the other shot, its points in `donor`'s pixels. */
    donor: Float32Array;
    donorPixels: Pixels;
    part: Part;
}

/**
 * Copies a part of a face from another shot onto `pixels`, lined up on the face points, matched to the
 * target's light and blended in at a soft edge.
 */
export function swapPart(pixels: Pixels, { target, donor, donorPixels, part }: Swap): void {
    const region = REGIONS[part];
    const toDonor = fitAffine(
        region.align.map((index) => pointAt(target, index)),
        region.align.map((index) => pointAt(donor, index)),
    );
    const polygons = region.outline.map((indices) =>
        grown(convexHull(indices.map((index) => pointAt(target, index))), region.grow),
    );
    const all = polygons.flat();
    const size = Math.max(...all.map(({ x }) => x)) - Math.min(...all.map(({ x }) => x));
    const soft = Math.max(2, (part === 'face' ? 0.06 : 0.08) * size);
    const left = Math.max(0, Math.floor(Math.min(...all.map(({ x }) => x)) - 2 * soft));
    const top = Math.max(0, Math.floor(Math.min(...all.map(({ y }) => y)) - 2 * soft));
    const right = Math.min(pixels.width - 1, Math.ceil(Math.max(...all.map(({ x }) => x)) + 2 * soft));
    const bottom = Math.min(pixels.height - 1, Math.ceil(Math.max(...all.map(({ y }) => y)) + 2 * soft));
    const width = right - left + 1;
    const height = bottom - top + 1;
    if (width < 2 || height < 2) return;

    const mask = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (polygons.some((polygon) => inside(polygon, x + left, y + top))) mask[y * width + x] = 1;
        }
    }
    // The hard edge, before softening, is where the two shots' light is compared.
    const edge = new Uint8Array(width * height);
    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            const at = y * width + x;
            if (mask[at] === 1 && (!mask[at - 1] || !mask[at + 1] || !mask[at - width] || !mask[at + width])) {
                edge[at] = 1;
            }
        }
    }
    feather(mask, width, height, soft / 2);

    const [a, b, c, d, e, f] = toDonor;
    const copied = new Float32Array(width * height * 3);
    const colour = new Float32Array(3);
    const targetSum = [0, 0, 0];
    const donorSum = [0, 0, 0];
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const at = y * width + x;
            if (mask[at] < 0.004 && !edge[at]) continue;
            const px = x + left;
            const py = y + top;
            sampleInto(donorPixels, a * px + b * py + c, d * px + e * py + f, colour);
            copied.set(colour, at * 3);
            if (edge[at]) {
                const index = (py * pixels.width + px) * 4;
                for (let channel = 0; channel < 3; channel++) {
                    targetSum[channel] += pixels.data[index + channel];
                    donorSum[channel] += colour[channel];
                }
            }
        }
    }
    // Shots taken a moment apart differ a little in exposure; scale the copy to the target's light.
    const gain = targetSum.map((sum, channel) => Math.min(1.3, Math.max(0.77, (sum + 1) / (donorSum[channel] + 1))));

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const at = y * width + x;
            const alpha = mask[at];
            if (alpha < 0.004) continue;
            const index = ((y + top) * pixels.width + x + left) * 4;
            for (let channel = 0; channel < 3; channel++) {
                const value = copied[at * 3 + channel] * gain[channel];
                pixels.data[index + channel] += (value - pixels.data[index + channel]) * alpha;
            }
        }
    }
}

/** Points in a shot's pixels, given as a share of its width and height, to compare shots of other sizes. */
const relativeCentre = (points: Float32Array, width: number, height: number): Point => {
    const centre = centreOf(points, MESH.noseBridge);
    return { x: centre.x / width, y: centre.y / height };
};

/**
 * Which face in another shot is the same person: the one nearest the same place in the frame, if it is
 * within a face's width of it. Returns its index, or -1.
 */
export function matchFace(
    face: Float32Array,
    size: { width: number; height: number },
    others: Float32Array[],
    otherSize: { width: number; height: number },
): number {
    const centre = relativeCentre(face, size.width, size.height);
    const reach = distance(pointAt(face, 234), pointAt(face, 454)) / size.width;
    let best = -1;
    let bestDistance = reach;
    others.forEach((other, index) => {
        const gap = distance(centre, relativeCentre(other, otherSize.width, otherSize.height));
        if (gap < bestDistance) {
            best = index;
            bestDistance = gap;
        }
    });
    return best;
}
