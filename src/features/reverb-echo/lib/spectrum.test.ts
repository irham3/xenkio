import { describe, expect, it } from 'vitest';
import { generateImpulse } from './impulse';
import { responsePower, soundSpectrum, wetCalibration } from './spectrum';

describe('wetCalibration', () => {
    it('turns down a reverb that rings only where the voice is', () => {
        const sampleRate = 48000;
        // A 400 Hz "voice", well inside the reverb's 200 Hz to 7.5 kHz bands
        const voice = Float32Array.from({ length: sampleRate * 2 }, (_, i) =>
            Math.sin((2 * Math.PI * 400 * i) / sampleRate),
        );
        const response = responsePower(generateImpulse({ decay: 2, size: 0.5 }, sampleRate));
        const gain = wetCalibration(soundSpectrum([voice]), response);
        // The unit-energy response concentrates its energy in a third of the spectrum, about +5 dB there
        expect(gain).toBeLessThan(0.75);
        expect(gain).toBeGreaterThan(0.2);
    });
});
