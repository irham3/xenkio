/** Frames summarised by each stored peak; also the deepest zoom, one peak per screen pixel. */
export const FRAMES_PER_PEAK = 128;

/**
 * Lowest and highest sample of every `FRAMES_PER_PEAK` frames across all channels, stored as
 * `[min0, max0, min1, max1, ...]`.
 */
export function computePeaks(channels: Float32Array[], framesPerPeak = FRAMES_PER_PEAK): Float32Array {
    const length = channels[0]?.length ?? 0;
    const count = Math.ceil(length / framesPerPeak);
    const peaks = new Float32Array(count * 2);
    for (let p = 0; p < count; p++) {
        const from = p * framesPerPeak;
        const to = Math.min(length, from + framesPerPeak);
        let min = 0;
        let max = 0;
        for (const channel of channels) {
            for (let i = from; i < to; i++) {
                const value = channel[i];
                if (value < min) min = value;
                if (value > max) max = value;
            }
        }
        peaks[p * 2] = min;
        peaks[p * 2 + 1] = max;
    }
    return peaks;
}

/** Lowest and highest value of the stored peaks from index `from` up to `to` (exclusive). */
export function peakRange(peaks: Float32Array, from: number, to: number): [number, number] {
    const count = peaks.length / 2;
    const start = Math.max(0, Math.floor(from));
    const end = Math.min(count, Math.max(start + 1, Math.ceil(to)));
    let min = 0;
    let max = 0;
    for (let p = start; p < end; p++) {
        if (peaks[p * 2] < min) min = peaks[p * 2];
        if (peaks[p * 2 + 1] > max) max = peaks[p * 2 + 1];
    }
    return [min, max];
}
