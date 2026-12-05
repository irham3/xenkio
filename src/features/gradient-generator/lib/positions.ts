/** Middle of the widest empty stretch of a 0-100 track, for placing a new stop or keyframe. */
export function midpointOfLargestGap(positions: number[]): number {
    const points = [0, ...positions, 100].sort((a, b) => a - b);
    let start = 0;
    let size = 0;
    for (let i = 1; i < points.length; i++) {
        if (points[i] - points[i - 1] > size) {
            start = points[i - 1];
            size = points[i] - start;
        }
    }
    return Math.round(start + size / 2);
}

/** Index of every item in position order, for CSS `order`: rows move on screen but keep their DOM node and focus. */
export function rankById<T extends { id: string }>(items: T[], position: (item: T) => number): Map<string, number> {
    const sorted = [...items].sort((a, b) => position(a) - position(b));
    return new Map(sorted.map((item, rank) => [item.id, rank]));
}
