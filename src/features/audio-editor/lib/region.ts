/** A stretch of the audio, in seconds, with `start < end`. */
export interface Region {
    start: number;
    end: number;
}

/** Shorter than this is treated as a click, not a selection. */
export const MIN_REGION = 0.01;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * The region between two points in either order, kept inside `0..duration`. Null when it is too short to be a
 * selection, which is what a click without a drag gives.
 */
export function regionBetween(a: number, b: number, duration: number): Region | null {
    const start = clamp(Math.min(a, b), 0, duration);
    const end = clamp(Math.max(a, b), 0, duration);
    return end - start >= MIN_REGION ? { start, end } : null;
}

/** Moves one edge of a region to `time`; the edges swap when it crosses the other one. */
export function setEdge(region: Region | null, edge: 'start' | 'end', time: number, duration: number): Region | null {
    if (!region) return edge === 'start' ? regionBetween(time, duration, duration) : regionBetween(0, time, duration);
    return edge === 'start' ? regionBetween(time, region.end, duration) : regionBetween(region.start, time, duration);
}

/** Where a time point lands after `cut` is taken out: later points move back, points inside go to its start. */
export function timeAfterCut(time: number, cut: Region): number {
    if (time <= cut.start) return time;
    if (time >= cut.end) return time - (cut.end - cut.start);
    return cut.start;
}

/** Where a time point lands after keeping only `kept`. */
export function timeAfterTrim(time: number, kept: Region): number {
    return clamp(time - kept.start, 0, kept.end - kept.start);
}

/** A region as whole sample frames at `rate`, inside `0..length`. */
export function toFrames(region: Region, rate: number, length: number): { from: number; to: number } {
    const from = clamp(Math.round(region.start * rate), 0, length);
    const to = clamp(Math.round(region.end * rate), from, length);
    return { from, to };
}
