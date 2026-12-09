import { describe, expect, it } from 'vitest';
import { denoiseChannel, DENOISE_DELAY } from './denoise-frames';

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
