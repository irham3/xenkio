import { SAMPLE_RATE, SPEECH_RATE } from '../constants';
import { resample } from './resample';

/** The channel as a single signal: the average of the sides. */
export function downmix(channels: Float32Array[]): Float32Array<ArrayBuffer> {
    const mono = new Float32Array(channels[0].length);
    for (const channel of channels) for (let i = 0; i < mono.length; i++) mono[i] += channel[i] / channels.length;
    return mono;
}

/** The voice track as the speech cleaner takes it: one channel at its own sample rate. */
export const forCleaner = (vocals: Float32Array[]) => resample(downmix(vocals), SAMPLE_RATE, SPEECH_RATE);

/** `a` minus `b`, side by side. A single channel in `b` is taken off both sides. */
export function subtract(a: Float32Array[], b: Float32Array[]): Float32Array<ArrayBuffer>[] {
    return a.map((channel, c) => {
        const other = b[Math.min(c, b.length - 1)];
        return Float32Array.from(channel, (value, i) => value - other[i]);
    });
}

/**
 * Splits separated vocals into the clean voice and what the cleaner took out of them. The cleaner works at
 * 16 kHz on one channel, so the difference it removed is brought back to full rate and taken off the original
 * vocals: everything above 8 kHz and the stereo image stay in the voice, and voice plus noise is exactly the vocals.
 */
export function splitSpeech(
    vocals: Float32Array[],
    speech: Float32Array,
    cleaned: Float32Array,
): { voice: Float32Array<ArrayBuffer>[]; noise: Float32Array<ArrayBuffer> } {
    const removed = Float32Array.from(speech, (value, i) => value - (cleaned[i] ?? value));
    const noise = resample(removed, SPEECH_RATE, SAMPLE_RATE, vocals[0].length);
    return { voice: subtract(vocals, [noise]), noise };
}

/** What is left of the recording when the vocals are taken out. */
export const withoutVocals = (original: Float32Array[], vocals: Float32Array[]) => subtract(original, vocals);

/** The multiplier for a layer set to `percent`, or silent when muted. */
export const layerGain = (percent: number, muted: boolean) => (muted ? 0 : percent / 100);

/** The layers added together at their volumes, as stereo. */
export function mixLayers(
    layers: { channels: Float32Array[] }[],
    gains: number[],
    length = layers[0]?.channels[0].length ?? 0,
): Float32Array<ArrayBuffer>[] {
    const mix = [new Float32Array(length), new Float32Array(length)];
    for (const [index, layer] of layers.entries()) {
        const gain = gains[index];
        if (gain === 0) continue;
        for (const [side, out] of mix.entries()) {
            const channel = layer.channels[Math.min(side, layer.channels.length - 1)];
            for (let i = 0; i < length; i++) out[i] += channel[i] * gain;
        }
    }
    return mix;
}

/**
 * Lowers the whole mix when it goes past `ceiling`, instead of letting it distort. Returns how many decibels
 * it was lowered by (0 when it already fit). Changes the arrays in place.
 */
export function fitPeak(channels: Float32Array[], ceiling = 0.98): number {
    let peak = 0;
    for (const channel of channels) for (const value of channel) peak = Math.max(peak, Math.abs(value));
    if (peak <= ceiling) return 0;
    const scale = ceiling / peak;
    for (const channel of channels) for (let i = 0; i < channel.length; i++) channel[i] *= scale;
    return -20 * Math.log10(scale);
}
