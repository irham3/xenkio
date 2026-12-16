/** RNNoise's output lags its input by two frames. */
export const DENOISE_DELAY = 960;

/** Rewrites `frame` (samples scaled to 16-bit range) with the noise taken out. */
export type FrameProcessor = (frame: Float32Array) => void;

/** Runs one channel through a frame-based denoiser and takes out its delay, so the output lines up with the input. */
export function denoiseChannel(
    input: Float32Array,
    frameSize: number,
    process: FrameProcessor,
    onFrame?: (done: number) => void,
): Float32Array<ArrayBuffer> {
    const output = new Float32Array(input.length);
    const frame = new Float32Array(frameSize);
    const total = input.length + DENOISE_DELAY;
    for (let start = 0; start < total; start += frameSize) {
        for (let i = 0; i < frameSize; i++) {
            const at = start + i;
            frame[i] = at < input.length ? input[at] * 32768 : 0;
        }
        process(frame);
        for (let i = 0; i < frameSize; i++) {
            const at = start + i - DENOISE_DELAY;
            if (at >= 0 && at < output.length) output[at] = frame[i] / 32768;
        }
        onFrame?.(Math.min(1, (start + frameSize) / total));
    }
    keepSignal(input, output);
    return output;
}

/** Frames the guard measures, in samples: 10 ms at 48 kHz. */
const GUARD_FRAME = 480;
/** The quietest tenth of the frames shows how loud the background noise is. */
const FLOOR_SHARE = 0.1;
/** Room for error in that estimate, as a power ratio (6 dB). */
const FLOOR_MARGIN = 4;
/** Share of the restored sound kept from one frame to the next as it eases back to the denoised one. */
const RELEASE = 0.8;

function framePowers(samples: Float32Array, frames: number): Float64Array {
    const powers = new Float64Array(frames);
    for (let f = 0; f < frames; f++) {
        const end = Math.min(samples.length, (f + 1) * GUARD_FRAME);
        let sum = 0;
        for (let i = f * GUARD_FRAME; i < end; i++) sum += samples[i] * samples[i];
        powers[f] = sum / (end - f * GUARD_FRAME);
    }
    return powers;
}

function noiseFloor(powers: Float64Array): number {
    const heard = Array.from(powers)
        .filter((power) => power > 1e-12)
        .sort((a, b) => a - b);
    return heard.length === 0 ? 0 : heard[Math.floor(heard.length * FLOOR_SHARE)];
}

/**
 * A speech denoiser can take a held, steady note (a sung or recited vowel, a musical tone) for noise and silence it.
 * No frame should lose more than the background noise it holds, so where `output` came out quieter than that, the
 * original `input` is blended back in, easing in and out so there is no click. Rewrites `output` in place.
 */
export function keepSignal(input: Float32Array, output: Float32Array): void {
    const frames = Math.ceil(input.length / GUARD_FRAME);
    const before = framePowers(input, frames);
    const after = framePowers(output, frames);
    const floor = noiseFloor(before) * FLOOR_MARGIN;

    // Share of the original each frame needs back to keep at least its sound above the noise
    const mix = new Float32Array(frames);
    for (let f = 0; f < frames; f++) {
        const target = before[f] - floor;
        if (target <= 0 || after[f] >= target) continue;
        const gap = Math.sqrt(before[f]) - Math.sqrt(after[f]);
        mix[f] = gap > 0 ? Math.min(1, (Math.sqrt(target) - Math.sqrt(after[f])) / gap) : 0;
    }
    // Ease out after and in before each restored stretch
    for (let f = 1; f < frames; f++) mix[f] = Math.max(mix[f], mix[f - 1] * RELEASE);
    for (let f = frames - 2; f >= 0; f--) mix[f] = Math.max(mix[f], mix[f + 1] * RELEASE);

    // Glide between frame centres, sample by sample
    for (let i = 0; i < input.length; i++) {
        const position = Math.max(0, i / GUARD_FRAME - 0.5);
        const f = Math.min(frames - 1, Math.floor(position));
        const next = Math.min(frames - 1, f + 1);
        const amount = mix[f] + (mix[next] - mix[f]) * (position - f);
        if (amount > 0) output[i] += (input[i] - output[i]) * amount;
    }
}
