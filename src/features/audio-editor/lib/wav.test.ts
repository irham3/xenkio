import { describe, expect, it } from 'vitest';
import { parseFloatWav } from './wav';

/** A float WAV the way ffmpeg writes it while streaming: data size left at 0xFFFFFFFF. */
function floatWav(samples: number[], channels: number, rate: number): Uint8Array {
    const bytes = new Uint8Array(44 + samples.length * 4);
    const view = new DataView(bytes.buffer);
    const text = (offset: number, value: string) => [...value].forEach((c, i) => (bytes[offset + i] = c.charCodeAt(0)));
    text(0, 'RIFF');
    text(8, 'WAVE');
    text(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 3, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, rate, true);
    view.setUint16(34, 32, true);
    text(36, 'data');
    view.setUint32(40, 0xffffffff, true);
    samples.forEach((value, i) => view.setFloat32(44 + i * 4, value, true));
    return bytes;
}

describe('parseFloatWav', () => {
    it('reads rate, channels and samples, also with an unset data size', () => {
        const wav = parseFloatWav(floatWav([0.5, -0.5, 0.25, -0.25], 2, 22050));
        expect(wav?.sampleRate).toBe(22050);
        expect(wav?.channels).toBe(2);
        expect(Array.from(wav?.samples ?? [])).toEqual([0.5, -0.5, 0.25, -0.25]);
    });

    it('rejects bytes that are not a WAV', () => {
        expect(parseFloatWav(new Uint8Array(20))).toBeNull();
    });
});
