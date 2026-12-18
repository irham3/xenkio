/** Length of one scored window, in seconds. Segments are built from whole windows. */
export const WINDOW_SECONDS = 0.5;

/** Past this length, one picture per window is taken instead of two, to keep the reading time down. */
const LONG_VIDEO_SECONDS = 600;

export interface Signals {
    /** Mean picture change inside each window. */
    motion: number[];
    /** The largest sudden rise in picture change inside each window, which a cut between shots causes. */
    change: number[];
    /** Root mean square level of the sound in each window. */
    loudness: number[];
}

export const windowCount = (duration: number) => Math.ceil(duration / WINDOW_SECONDS);

/** Seconds between two sampled pictures. */
export const sampleStep = (duration: number) => (duration > LONG_VIDEO_SECONDS ? WINDOW_SECONDS : WINDOW_SECONDS / 2);

/** When to take a picture. */
export function sampleTimes(duration: number, step: number): number[] {
    return Array.from({ length: Math.ceil(duration / step) }, (_, index) => index * step);
}

/**
 * Motion and picture jumps per window. `differences[i]` is how much picture i differs from picture i - 1,
 * and picture i was taken at i * step seconds.
 */
export function windowSignals(
    differences: number[],
    step: number,
    duration: number,
): Pick<Signals, 'motion' | 'change'> {
    const count = windowCount(duration);
    const sums = new Array<number>(count).fill(0);
    const sizes = new Array<number>(count).fill(0);
    const change = new Array<number>(count).fill(0);
    differences.forEach((difference, index) => {
        const window = Math.min(count - 1, Math.floor((index * step) / WINDOW_SECONDS));
        sums[window] += difference;
        sizes[window] += 1;
        if (index > 0) change[window] = Math.max(change[window], difference - differences[index - 1]);
    });
    return { motion: sums.map((sum, window) => (sizes[window] ? sum / sizes[window] : 0)), change };
}

/** Sound level per window, from the loudest channel. */
export function loudnessPerWindow(channels: Float32Array[], sampleRate: number, duration: number): number[] {
    const size = Math.max(1, Math.round(sampleRate * WINDOW_SECONDS));
    return Array.from({ length: windowCount(duration) }, (_, window) => {
        const from = window * size;
        let loudest = 0;
        for (const samples of channels) {
            const to = Math.min(samples.length, from + size);
            let sum = 0;
            for (let i = from; i < to; i++) sum += samples[i] * samples[i];
            if (to > from) loudest = Math.max(loudest, Math.sqrt(sum / (to - from)));
        }
        return loudest;
    });
}
