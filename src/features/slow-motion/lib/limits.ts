import { LIMITS, SMOOTH_MARGIN } from '../constants';
import type { Backend, SpeedPlan } from '../types';

const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);

/** The size the frames are made at: the video's own, or smaller to fit the backend. Both sides are even. */
export function workSize(width: number, height: number, backend: Backend) {
    const scale = Math.min(1, LIMITS[backend].longSide / Math.max(width, height));
    return { width: even(width * scale), height: even(height * scale), scaled: scale < 1 };
}

/** The longest range, in seconds, a clip of this frame rate may use on this backend. */
export function maxSeconds(fps: number, backend: Backend) {
    return Math.floor((LIMITS[backend].maxFrames / Math.max(fps, 1)) * 10) / 10;
}

/** Why smooth mode would do nothing here, or null. */
export function smoothProblem(fps: number, plan: SpeedPlan) {
    return plan.kind === 'smooth' && fps >= plan.fps * SMOOTH_MARGIN
        ? `This video already runs at about ${Math.round(fps)} frames a second. Choose a slowdown instead.`
        : null;
}
