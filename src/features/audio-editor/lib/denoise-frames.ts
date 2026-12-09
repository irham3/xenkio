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
    return output;
}
