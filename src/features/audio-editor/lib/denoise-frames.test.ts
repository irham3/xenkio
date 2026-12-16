import { describe, expect, it } from 'vitest';
import { denoiseChannel, DENOISE_DELAY, keepSignal } from './denoise-frames';

describe('denoiseChannel', () => {
    it('takes out the delay of the frame processor', () => {
        const line = new Float32Array(DENOISE_DELAY);
        let at = 0;
        const delay = (frame: Float32Array) =>
            frame.forEach((value, i) => {
                frame[i] = line[at];
                line[at] = value;
                at = (at + 1) % line.length;
            });
        const input = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(i / 7) * 0.5);
        expect(denoiseChannel(input, 480, delay)).toEqual(input);
    });
});

describe('keepSignal', () => {
    const rms = (samples: Float32Array, from: number, to: number) =>
        Math.sqrt(samples.subarray(from, to).reduce((sum, value) => sum + value * value, 0) / (to - from));

    it('brings back a held note the denoiser silenced, and keeps the noise out', () => {
        const length = 48000;
        let seed = 1;
        const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.02;
        const note = (i: number) => (i >= 24000 && i < 36000 ? Math.sin(i / 10) * 0.3 : 0);
        const input = Float32Array.from({ length }, (_, i) => noise() + note(i));
        // A denoiser that took the whole note for noise: it removed everything
        const output = new Float32Array(length);

        keepSignal(input, output);

        expect(rms(output, 25000, 35000)).toBeGreaterThan(0.9 * rms(input, 25000, 35000));
        expect(rms(output, 2000, 20000)).toBeLessThan(0.1 * rms(input, 2000, 20000));
    });
});
