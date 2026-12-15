import { describe, expect, it } from 'vitest';
import { pickVoiceChannel } from './voice';

const tone = (gain: number, phase = 0) => Float32Array.from({ length: 4800 }, (_, i) => gain * Math.sin(i / 7 + phase));

describe('pickVoiceChannel', () => {
    it('keeps the louder channel of a copied mono voice and leaves real stereo alone', () => {
        const copied = pickVoiceChannel({ sampleRate: 48000, channels: [tone(0.5), tone(1)] });
        expect(copied.channels).toHaveLength(1);
        expect(copied.channels[0][10]).toBeCloseTo(Math.sin(10 / 7));

        const stereo = { sampleRate: 48000, channels: [tone(1), tone(0.9, 2)] };
        expect(pickVoiceChannel(stereo)).toBe(stereo);
    });
});
