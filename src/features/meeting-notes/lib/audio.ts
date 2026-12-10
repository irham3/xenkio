export const SAMPLE_RATE = 16000;

/** Box-filter resampling to 16 kHz, enough for speech models. */
export function to16k(input: Float32Array, rate: number): Float32Array {
    if (rate === SAMPLE_RATE) return input.slice();
    const step = rate / SAMPLE_RATE;
    const out = new Float32Array(Math.floor(input.length / step));
    for (let i = 0; i < out.length; i++) {
        const from = Math.floor(i * step);
        const to = Math.max(from + 1, Math.floor((i + 1) * step));
        let sum = 0;
        for (let j = from; j < to; j++) sum += input[j];
        out[i] = sum / (to - from);
    }
    return out;
}

/** A growing 16-bit mono recording; two bytes a sample keeps an hour near 115 MB. */
export class Track {
    private data = new Int16Array(SAMPLE_RATE * 60);
    length = 0;

    append(samples: Float32Array): void {
        if (this.length + samples.length > this.data.length) {
            const next = new Int16Array(Math.max(this.data.length * 2, this.length + samples.length));
            next.set(this.data.subarray(0, this.length));
            this.data = next;
        }
        for (let i = 0; i < samples.length; i++) {
            this.data[this.length + i] = Math.max(-1, Math.min(1, samples[i])) * 32767;
        }
        this.length += samples.length;
    }

    /** Samples between two times, in seconds, as the models expect them. */
    slice(start: number, end: number): Float32Array {
        const from = Math.max(0, Math.floor(start * SAMPLE_RATE));
        const to = Math.min(this.length, Math.ceil(end * SAMPLE_RATE));
        const out = new Float32Array(Math.max(0, to - from));
        for (let i = 0; i < out.length; i++) out[i] = this.data[from + i] / 32767;
        return out;
    }

    samples(): Int16Array {
        return this.data.subarray(0, this.length);
    }
}

/** Mixes the tracks into one WAV file, which every player can seek in. */
export function toWav(tracks: Track[]): Blob {
    const length = Math.max(0, ...tracks.map((track) => track.length));
    const mix = new Int16Array(length);
    for (const track of tracks) {
        const samples = track.samples();
        for (let i = 0; i < samples.length; i++) mix[i] = Math.max(-32768, Math.min(32767, mix[i] + samples[i]));
    }
    const header = new DataView(new ArrayBuffer(44));
    const text = (at: number, value: string) => {
        for (let i = 0; i < value.length; i++) header.setUint8(at + i, value.charCodeAt(i));
    };
    text(0, 'RIFF');
    header.setUint32(4, 36 + length * 2, true);
    text(8, 'WAVEfmt ');
    header.setUint32(16, 16, true);
    header.setUint16(20, 1, true);
    header.setUint16(22, 1, true);
    header.setUint32(24, SAMPLE_RATE, true);
    header.setUint32(28, SAMPLE_RATE * 2, true);
    header.setUint16(32, 2, true);
    header.setUint16(34, 16, true);
    text(36, 'data');
    header.setUint32(40, length * 2, true);
    return new Blob([header, mix], { type: 'audio/wav' });
}

/** Decodes any audio or video file the browser can play into 16 kHz mono samples. */
export async function decodeFile(file: Blob): Promise<Float32Array> {
    const context = new AudioContext({ sampleRate: SAMPLE_RATE });
    try {
        const buffer = await context.decodeAudioData(await file.arrayBuffer());
        const mono = new Float32Array(buffer.length);
        for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
            const data = buffer.getChannelData(channel);
            for (let i = 0; i < data.length; i++) mono[i] += data[i] / buffer.numberOfChannels;
        }
        return mono;
    } finally {
        void context.close();
    }
}
