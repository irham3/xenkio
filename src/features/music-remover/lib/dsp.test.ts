import { describe, expect, it } from 'vitest';
import { istft, separateInChunks, stft } from './dsp';

const tone = (length: number) => Float32Array.from({ length }, (_, i) => Math.sin(i * 0.07) * 0.5);
const worstError = (a: Float32Array, b: Float32Array) => Math.max(...a.map((value, i) => Math.abs(value - b[i])));

describe('music remover dsp', () => {
    it('gets the signal back from its spectrogram', () => {
        const signal = tone(441 * 20);
        expect(worstError(istft(stft(signal, 2048, 441), 2048, 441, signal.length), signal)).toBeLessThan(1e-4);
    });

    it('leaves no seams when a model hands every chunk back unchanged', async () => {
        for (const length of [300, 2500]) {
            const signal = tone(length);
            const [left] = await separateInChunks([signal, signal], 1000, async (chunk) => chunk);
            expect(left.length).toBe(length);
            expect(worstError(left, signal)).toBeLessThan(1e-5);
        }
    });
});
