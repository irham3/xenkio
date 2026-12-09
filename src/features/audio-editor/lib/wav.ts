import { frameCount, type Pcm } from './pcm';

/** 16-bit PCM WAV file of `pcm`. Samples past full scale are clipped. */
export function encodeWav(pcm: Pcm): Blob {
    const frames = frameCount(pcm);
    const channels = pcm.channels.length;
    const dataBytes = frames * channels * 2;
    const buffer = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buffer);
    const text = (offset: number, value: string) => {
        for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
    };

    text(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    text(8, 'WAVE');
    text(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, pcm.sampleRate, true);
    view.setUint32(28, pcm.sampleRate * channels * 2, true);
    view.setUint16(32, channels * 2, true);
    view.setUint16(34, 16, true);
    text(36, 'data');
    view.setUint32(40, dataBytes, true);

    const samples = new Int16Array(buffer, 44, frames * channels);
    for (let c = 0; c < channels; c++) {
        const channel = pcm.channels[c];
        for (let i = 0; i < frames; i++) {
            const value = Math.max(-1, Math.min(1, channel[i]));
            samples[i * channels + c] = value < 0 ? value * 0x8000 : value * 0x7fff;
        }
    }
    return new Blob([buffer], { type: 'audio/wav' });
}

/** Samples of a 32-bit float WAV (as ffmpeg writes with `pcm_f32le`), still interleaved. */
export interface FloatWav {
    sampleRate: number;
    channels: number;
    samples: Float32Array<ArrayBuffer>;
}

/** Reads a 32-bit float WAV. Null when the bytes are not one. */
export function parseFloatWav(bytes: Uint8Array): FloatWav | null {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const tag = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
    if (bytes.byteLength < 12 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return null;
    let format: { channels: number; sampleRate: number; bits: number } | null = null;
    let offset = 12;
    while (offset + 8 <= bytes.byteLength) {
        const id = tag(offset);
        const size = view.getUint32(offset + 4, true);
        const body = offset + 8;
        if (id === 'fmt ') {
            format = {
                channels: view.getUint16(body + 2, true),
                sampleRate: view.getUint32(body + 4, true),
                bits: view.getUint16(body + 14, true),
            };
        } else if (id === 'data' && format) {
            if (format.bits !== 32 || format.channels < 1) return null;
            // ffmpeg may leave the size unset when it streams, so the data runs to the end of the file
            const end = size === 0 || size === 0xffffffff ? bytes.byteLength : Math.min(bytes.byteLength, body + size);
            const samples = new Float32Array(bytes.slice(body, body + Math.floor((end - body) / 4) * 4).buffer);
            return { sampleRate: format.sampleRate, channels: format.channels, samples };
        }
        offset = body + size + (size % 2);
    }
    return null;
}
