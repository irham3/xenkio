import { describe, expect, it } from 'vitest';
import { integratedLoudness } from './loudness';

const sine = (seconds: number, dbfs: number, rate = 48000) =>
    Float32Array.from(
        { length: seconds * rate },
        (_, i) => 10 ** (dbfs / 20) * Math.sin((2 * Math.PI * 997 * i) / rate),
    );

describe('integratedLoudness', () => {
    it('reads the EBU reference tone and ignores silence around it', () => {
        const tone = sine(3, -23);
        const padded = new Float32Array(48000 * 6);
        padded.set(tone);
        expect(integratedLoudness([tone, tone], 48000)).toBeCloseTo(-23, 1);
        expect(integratedLoudness([padded, padded], 48000)).toBeCloseTo(-23, 0);
        expect(integratedLoudness([new Float32Array(48000)], 48000)).toBeNull();
    });
});
