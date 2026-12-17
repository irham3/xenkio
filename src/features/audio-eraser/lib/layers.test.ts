import { describe, expect, it } from 'vitest';
import { fitPeak, forCleaner, layerGain, mixLayers, splitSpeech, withoutVocals } from './layers';
import { resample } from './resample';

const tone = (hz: number, rate: number, seconds: number, level = 0.4) =>
    Float32Array.from(
        { length: Math.round(rate * seconds) },
        (_, i) => level * Math.sin((2 * Math.PI * hz * i) / rate),
    );
const rms = (signal: Float32Array, from = 0, to = signal.length) => {
    let sum = 0;
    for (let i = from; i < to; i++) sum += signal[i] ** 2;
    return Math.sqrt(sum / (to - from));
};

describe('resample', () => {
    it('keeps a tone at its level going down to 16 kHz and back', () => {
        const input = tone(440, 44100, 1);
        const down = resample(input, 44100, 16000);
        const back = resample(down, 16000, 44100, input.length);
        expect(down).toHaveLength(16000);
        expect(rms(back, 4000, 40000)).toBeCloseTo(rms(input, 4000, 40000), 2);
    });
});

describe('layers', () => {
    it('add up to the recording when every layer is at full volume', () => {
        const voiceTone = tone(300, 44100, 1);
        const music = [tone(110, 44100, 1, 0.3), tone(165, 44100, 1, 0.3)];
        const original = music.map((channel) => channel.map((value, i) => value + voiceTone[i]));
        const vocals = [voiceTone, voiceTone];
        // A cleaner that takes a tenth of the voice out as "noise"
        const speech = forCleaner(vocals);
        const cleaned = speech.map((value) => value * 0.9);

        const { voice, noise } = splitSpeech(vocals, speech, cleaned);
        const layers = [{ channels: voice }, { channels: [noise] }, { channels: withoutVocals(original, vocals) }];
        const mix = mixLayers(layers, [1, 1, 1]);

        expect(rms(noise)).toBeGreaterThan(0.01);
        mix.forEach((channel, c) => channel.forEach((value, i) => expect(value).toBeCloseTo(original[c][i], 4)));
    });

    it('mutes a layer and lowers a loud mix instead of clipping it', () => {
        const loud = { channels: [Float32Array.of(0.8, -0.8)] };
        const mix = mixLayers([loud, loud], [layerGain(150, false), layerGain(100, true)]);
        expect(mix[0][0]).toBeCloseTo(1.2);

        const lowered = fitPeak(mix);
        expect(Math.abs(mix[0][0])).toBeCloseTo(0.98);
        expect(lowered).toBeCloseTo(1.76, 1);
        expect(fitPeak(mix)).toBeCloseTo(0, 3);
    });
});
