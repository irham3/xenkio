import { SNAP } from '../constants';
import type { OutputFrame, SpeedPlan } from '../types';

/**
 * Frames of a clip slowed by `factor`: each source frame, then `factor - 1` made-up ones, played at the source
 * frame rate. `a` and `b` are the times of two neighbouring source frames and `start` is where the range begins.
 */
export function slowFrames(a: number, b: number, factor: number, start: number): OutputFrame[] {
    const gap = b - a;
    return Array.from({ length: factor }, (_, k) => ({
        t: k / factor,
        time: (a - start) * factor + k * gap,
        duration: gap,
    }));
}

/**
 * Frames of a clip raised to `fps`, on a fixed grid of 1/fps seconds from `start`. Returns those that fall in
 * [a, b) and the number of the next grid frame. `next` is the first grid frame not yet made.
 */
export function smoothFrames(a: number, b: number, start: number, fps: number, next: number) {
    const frames: OutputFrame[] = [];
    let index = next;
    for (; index / fps + start < b; index++) {
        const at = index / fps + start;
        const t = (at - a) / (b - a);
        frames.push({ t: t < SNAP ? 0 : t, time: index / fps, duration: 1 / fps });
    }
    return { frames, next: index };
}

/** The grid frames at or after the last source frame, up to its end: all of them copies of that frame. */
export function smoothTail(last: number, start: number, fps: number, next: number): OutputFrame[] {
    const frames: OutputFrame[] = [];
    for (let index = next; index / fps + start <= last + 1e-9; index++) {
        frames.push({ t: 0, time: index / fps, duration: 1 / fps });
    }
    return frames;
}

/** How many frames and seconds the result has, and how many of those need a run of the model. */
export function outputCounts(frameCount: number, seconds: number, plan: SpeedPlan) {
    if (plan.kind === 'slow') {
        return {
            frames: frameCount * plan.factor,
            seconds: seconds * plan.factor,
            made: Math.max(0, frameCount - 1) * (plan.factor - 1),
        };
    }
    const frames = Math.max(1, Math.round(seconds * plan.fps));
    return { frames, seconds, made: Math.max(0, frames - frameCount) };
}
