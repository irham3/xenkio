import { describe, expect, it } from 'vitest';
import { generateImpulse } from './impulse';

const energy = (samples: Float32Array, from: number, to: number) => {
    let sum = 0;
    for (let i = from; i < to; i++) sum += samples[i] * samples[i];
    return sum;
};

describe('generateImpulse', () => {
    it('is repeatable, stereo, as long as the decay and falls away', () => {
        const shape = { decay: 2, size: 0.6 };
        const [left, right] = generateImpulse(shape, 8000);
        expect(left.length).toBe(16000);
        expect(generateImpulse(shape, 8000)[0]).toEqual(left);
        expect(right).not.toEqual(left);
        // 60 dB over the whole length: the last tenth holds a tiny share of the first tenth's energy
        expect(energy(left, 14400, 16000)).toBeLessThan(energy(left, 0, 1600) * 1e-3);
    });
});
