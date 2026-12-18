import type { Range } from '@/features/jump-cut/lib/cuts';
import { WINDOW_SECONDS, type Signals } from './signals';

const WEIGHTS: Record<keyof Signals, number> = { motion: 0.5, change: 0.2, loudness: 0.3 };
const SMOOTH_RADIUS = 1;
/** Scores are measured against this share of the way up the sorted values, so one outburst does not flatten the rest. */
const REFERENCE_QUANTILE = 0.95;

export const MIN_SEGMENT_SECONDS = 2;
export const MAX_SEGMENT_SECONDS = 6;
/** The shortest video worth trimming, in seconds. */
export const MIN_VIDEO_SECONDS = 5;

const MIN_WINDOWS = MIN_SEGMENT_SECONDS / WINDOW_SECONDS;
const MAX_WINDOWS = MAX_SEGMENT_SECONDS / WINDOW_SECONDS;

/** Values scaled so that the reference level becomes 1 and nothing goes above it. */
function normalise(values: number[]): number[] {
    const sorted = [...values].sort((a, b) => a - b);
    const reference = sorted[Math.floor((sorted.length - 1) * REFERENCE_QUANTILE)] ?? 0;
    return values.map((value) => (reference > 0 ? Math.min(1, value / reference) : 0));
}

function smooth(values: number[], radius: number): number[] {
    return values.map((_, index) => {
        const from = Math.max(0, index - radius);
        const to = Math.min(values.length, index + radius + 1);
        let sum = 0;
        for (let i = from; i < to; i++) sum += values[i];
        return sum / (to - from);
    });
}

/** One liveliness score per window, from 0 (nothing happens) to 1. */
export function scoreWindows(signals: Signals): number[] {
    const motion = normalise(signals.motion);
    const change = normalise(signals.change);
    const loudness = normalise(signals.loudness);
    const combined = motion.map(
        (value, index) => value * WEIGHTS.motion + change[index] * WEIGHTS.change + loudness[index] * WEIGHTS.loudness,
    );
    return smooth(combined, SMOOTH_RADIUS);
}

interface Candidate {
    from: number;
    length: number;
    mean: number;
}

/** Every stretch of 2 to 6 seconds, best first. Ties go to the earlier one. */
function rankCandidates(scores: number[]): Candidate[] {
    const prefix = [0];
    for (const score of scores) prefix.push(prefix[prefix.length - 1] + score);
    const candidates: Candidate[] = [];
    for (let from = 0; from < scores.length; from++) {
        for (let length = MIN_WINDOWS; length <= Math.min(MAX_WINDOWS, scores.length - from); length++) {
            candidates.push({ from, length, mean: (prefix[from + length] - prefix[from]) / length });
        }
    }
    return candidates.sort((a, b) => b.mean - a.mean || a.from - b.from || b.length - a.length);
}

const isFree = (taken: boolean[], from: number, length: number) => !taken.slice(from, from + length).some(Boolean);

/** A single free window between two chosen ones is taken too, while the budget allows, so the cut does not stutter. */
function fillSmallGaps(taken: boolean[], budget: number): void {
    let left = budget;
    for (let window = 1; window < taken.length - 1 && left > 0; window++) {
        if (!taken[window] && taken[window - 1] && taken[window + 1]) {
            taken[window] = true;
            left -= 1;
        }
    }
}

/**
 * The liveliest stretches, in time order, that together last at most `target` seconds.
 * Touching stretches become one.
 */
export function pickSegments(scores: number[], target: number, duration: number): Range[] {
    const taken = new Array<boolean>(scores.length).fill(false);
    let left = Math.min(scores.length, Math.floor(target / WINDOW_SECONDS));
    for (const { from, length } of rankCandidates(scores)) {
        if (left < MIN_WINDOWS) break;
        if (length > left || !isFree(taken, from, length)) continue;
        taken.fill(true, from, from + length);
        left -= length;
    }
    fillSmallGaps(taken, left);

    const segments: Range[] = [];
    let from = -1;
    for (let window = 0; window <= taken.length; window++) {
        if (taken[window]) {
            if (from < 0) from = window;
        } else if (from >= 0) {
            segments.push({ start: from * WINDOW_SECONDS, end: Math.min(duration, window * WINDOW_SECONDS) });
            from = -1;
        }
    }
    return segments;
}

/** Everything the segments leave out, which is what the cutter removes. */
export function complement(segments: Range[], duration: number): Range[] {
    const gaps: Range[] = [];
    let next = 0;
    for (const segment of segments) {
        if (segment.start > next) gaps.push({ start: next, end: segment.start });
        next = segment.end;
    }
    if (next < duration) gaps.push({ start: next, end: duration });
    return gaps;
}

/** Common lengths that leave something to cut, plus a few shares of the video. */
export function targetOptions(duration: number): { label: string; seconds: number }[] {
    const seconds = [15, 30, 60]
        .filter((value) => value <= duration / 2)
        .map((value) => ({ label: `${value} s`, seconds: value }));
    const shares = [10, 25, 50].map((percent) => ({
        label: `${percent}%`,
        seconds: Math.max(MIN_SEGMENT_SECONDS, Math.round((duration * percent) / 100)),
    }));
    return [...seconds, ...shares].filter(
        (option, index, all) => all.findIndex((other) => other.seconds === option.seconds) === index,
    );
}

export function defaultTarget(duration: number): number {
    const options = targetOptions(duration);
    return options.find((option) => option.seconds <= duration / 2)?.seconds ?? MIN_SEGMENT_SECONDS;
}
