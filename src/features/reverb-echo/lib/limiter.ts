/**
 * Look-ahead peak limiter, applied in place: keeps every sample of every channel at or under `ceilingDb` while
 * touching as little as it can. The gain starts to fall `attack` seconds before a peak, in a straight line so there
 * is no click, and comes back up over about `release` seconds. Unlike the browser's compressor it adds no makeup
 * gain, so quiet parts stay exactly as they were.
 */
export function limitPeaks(
    channels: Float32Array[],
    sampleRate: number,
    ceilingDb: number,
    attack = 0.005,
    release = 0.08,
): void {
    const length = channels[0]?.length ?? 0;
    if (length === 0) return;
    const ceiling = 10 ** (ceilingDb / 20);
    const look = Math.max(1, Math.round(attack * sampleRate));

    // Gain each sample needs on its own
    const needed = new Float32Array(length);
    for (let i = 0; i < length; i++) {
        let peak = 0;
        for (const channel of channels) peak = Math.max(peak, Math.abs(channel[i]));
        needed[i] = peak > ceiling ? ceiling / peak : 1;
    }

    // Lowest need over the next `look` samples (a sliding minimum, kept in a queue of candidate indices)
    const ahead = new Float32Array(length);
    const queue = new Int32Array(length);
    let head = 0;
    let tail = 0;
    for (let i = length - 1; i >= 0; i--) {
        while (tail > head && needed[queue[tail - 1]] >= needed[i]) tail--;
        queue[tail++] = i;
        while (queue[head] > i + look) head++;
        ahead[i] = needed[queue[head]];
    }

    // Averaging the last `look` values turns each drop into a ramp that still reaches the need at the peak
    const recover = 1 - Math.exp(-1 / (release * sampleRate));
    // Before the start the gain was 1
    let sum = look;
    let gain = 1;
    for (let i = 0; i < length; i++) {
        sum += ahead[i] - (i >= look ? ahead[i - look] : 1);
        const target = Math.min(1, sum / look);
        gain = target < gain ? target : gain + (target - gain) * recover;
        const applied = Math.min(gain, needed[i]);
        for (const channel of channels) channel[i] *= applied;
    }
}
