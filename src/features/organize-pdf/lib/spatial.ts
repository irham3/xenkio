export type Direction = 'left' | 'right' | 'up' | 'down';

export interface Box {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

const TOLERANCE = 1;

/**
 * Index of the box an arrow key should move focus to, from where each box is drawn, or -1
 * when nothing lies that way. A box counts only if it starts past the current box's far edge;
 * boxes in the same row or column win, nearest first.
 */
export function nearestInDirection(current: Box, boxes: Box[], direction: Direction): number {
    const horizontal = direction === 'left' || direction === 'right';
    let best = -1;
    let bestAligned = false;
    let bestScore = Infinity;

    boxes.forEach((box, i) => {
        const gap =
            direction === 'right'
                ? box.left - current.right
                : direction === 'left'
                  ? current.left - box.right
                  : direction === 'down'
                    ? box.top - current.bottom
                    : current.top - box.bottom;
        if (gap < -TOLERANCE) return;

        const [lowA, highA, lowB, highB] = horizontal
            ? [current.top, current.bottom, box.top, box.bottom]
            : [current.left, current.right, box.left, box.right];
        const aligned = lowB < highA - TOLERANCE && highB > lowA + TOLERANCE;
        const offset = Math.abs((lowA + highA) / 2 - (lowB + highB) / 2);
        const score = aligned ? gap * 1e6 + offset : gap + 2 * offset;

        if ((aligned && !bestAligned) || (aligned === bestAligned && score < bestScore)) {
            best = i;
            bestAligned = aligned;
            bestScore = score;
        }
    });
    return best;
}
