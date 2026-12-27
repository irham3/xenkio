import { depthInside, smallPatches } from './clean-edges';

/** Half the widest break in an outline that is still seen as closed, as a part of the longest side. */
const GAP_REACH = 0.006;

/** The radius, in pixels, of the disc that finds the outside. */
export const gapReach = (width: number, height: number) => Math.max(2, GAP_REACH * Math.max(width, height));

/** Marks every open pixel that touches a corner through other open pixels. */
function reachedFromCorners(open: (i: number) => boolean, width: number, height: number): Float32Array {
    const total = width * height;
    const reached = new Float32Array(total);
    const stack: number[] = [];
    const visit = (i: number) => {
        if (reached[i] || !open(i)) return;
        reached[i] = 1;
        stack.push(i);
    };
    [0, width - 1, total - width, total - 1].forEach(visit);
    for (let i = stack.pop(); i !== undefined; i = stack.pop()) {
        const x = i % width;
        if (x > 0) visit(i - 1);
        if (x < width - 1) visit(i + 1);
        if (i >= width) visit(i - width);
        if (i + width < total) visit(i + width);
    }
    return reached;
}

/**
 * Marks the open pixels around the subject with 1. A disc as wide as the widest gap rolls in from the corners, so it
 * cannot slip through a small break in an outline and empty what lies behind it.
 */
export function findOutside(open: Float32Array, width: number, height: number): Float32Array {
    const reach = gapReach(width, height);
    const room = depthInside(open, width, height);
    const rolled = reachedFromCorners((i) => room[i] > reach, width, height);
    const fromDisc = depthInside(
        rolled.map((value) => 1 - value),
        width,
        height,
    );
    const cleared = (i: number) => open[i] === 1 && fromDisc[i] <= reach;
    // The disc cannot enter a tight corner between two strokes, so the scraps it leaves there go too.
    const scraps = smallPatches((i) => open[i] === 1 && !cleared(i), width, height, (2 * reach) ** 2);
    return reachedFromCorners((i) => cleared(i) || scraps[i] === 1, width, height);
}
