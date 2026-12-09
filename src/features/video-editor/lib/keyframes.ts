/**
 * Picks where a lossless cut can start. A stream copy can only begin on a keyframe, so the in point moves to the
 * keyframe closest to the one asked for (the earlier one on a tie, so nothing asked for is lost). `keyframes` is
 * sorted ascending. Returns null when there are none.
 */
export function nearestKeyframe(keyframes: readonly number[], time: number, before?: number): number | null {
    const usable = before === undefined ? keyframes : keyframes.filter((key) => key < before);
    if (usable.length === 0) return null;
    let low = 0;
    let high = usable.length - 1;
    // Binary search for the last keyframe at or before `time`
    while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        if (usable[mid] <= time) low = mid;
        else high = mid - 1;
    }
    const atOrBefore = usable[low];
    if (atOrBefore > time) return atOrBefore; // time is before the first keyframe
    const after = usable[low + 1];
    if (after === undefined) return atOrBefore;
    return after - time < time - atOrBefore ? after : atOrBefore;
}
