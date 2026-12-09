import { toFrames, type Region } from './region';

/** Decoded audio held as one Float32Array per channel (one or two), all the same length. */
export interface Pcm {
    sampleRate: number;
    channels: Float32Array<ArrayBuffer>[];
}

export const frameCount = (pcm: Pcm) => pcm.channels[0]?.length ?? 0;
export const durationOf = (pcm: Pcm) => frameCount(pcm) / pcm.sampleRate;
export const byteSize = (pcm: Pcm) => frameCount(pcm) * pcm.channels.length * 4;

const mapChannels = (pcm: Pcm, fn: (channel: Float32Array<ArrayBuffer>) => Float32Array<ArrayBuffer>): Pcm => ({
    sampleRate: pcm.sampleRate,
    channels: pcm.channels.map(fn),
});

/** Only the frames of `region`. */
export function trimTo(pcm: Pcm, region: Region): Pcm {
    const { from, to } = toFrames(region, pcm.sampleRate, frameCount(pcm));
    return mapChannels(pcm, (channel) => channel.slice(from, to));
}

/** Everything except the frames of `region`. */
export function cutOut(pcm: Pcm, region: Region): Pcm {
    const length = frameCount(pcm);
    const { from, to } = toFrames(region, pcm.sampleRate, length);
    return mapChannels(pcm, (channel) => {
        const out = new Float32Array(length - (to - from));
        out.set(channel.subarray(0, from), 0);
        out.set(channel.subarray(to), from);
        return out;
    });
}

/** Linear fade over the first (`in`) or last (`out`) `seconds`, capped at the whole clip. */
export function fade(pcm: Pcm, direction: 'in' | 'out', seconds: number): Pcm {
    const length = frameCount(pcm);
    const frames = Math.min(length, Math.round(seconds * pcm.sampleRate));
    return mapChannels(pcm, (channel) => {
        const out = channel.slice();
        for (let i = 0; i < frames; i++) {
            const gain = i / frames;
            if (direction === 'in') out[i] *= gain;
            else out[length - 1 - i] *= gain;
        }
        return out;
    });
}

/** Changes the level by `db` decibels, inside `region` when one is given. */
export function applyGain(pcm: Pcm, db: number, region: Region | null): Pcm {
    const length = frameCount(pcm);
    const { from, to } = region ? toFrames(region, pcm.sampleRate, length) : { from: 0, to: length };
    const factor = 10 ** (db / 20);
    return mapChannels(pcm, (channel) => {
        const out = channel.slice();
        for (let i = from; i < to; i++) out[i] *= factor;
        return out;
    });
}

/** Plays the audio backwards, inside `region` when one is given. */
export function reverse(pcm: Pcm, region: Region | null): Pcm {
    const length = frameCount(pcm);
    const { from, to } = region ? toFrames(region, pcm.sampleRate, length) : { from: 0, to: length };
    return mapChannels(pcm, (channel) => {
        const out = channel.slice();
        out.subarray(from, to).reverse();
        return out;
    });
}

/** One channel holding the average of all channels. */
export function toMono(pcm: Pcm): Pcm {
    if (pcm.channels.length === 1) return pcm;
    const length = frameCount(pcm);
    const out = new Float32Array(length);
    const share = 1 / pcm.channels.length;
    for (const channel of pcm.channels) for (let i = 0; i < length; i++) out[i] += channel[i] * share;
    return { sampleRate: pcm.sampleRate, channels: [out] };
}

/** `b` added after `a`. A mono side is copied to both channels when the other side is stereo. */
export function append(a: Pcm, b: Pcm): Pcm {
    if (a.sampleRate !== b.sampleRate) throw new Error('Both parts must share one sample rate.');
    const count = Math.max(a.channels.length, b.channels.length);
    const pick = (pcm: Pcm, i: number) => pcm.channels[Math.min(i, pcm.channels.length - 1)];
    const channels = Array.from({ length: count }, (_, i) => {
        const first = pick(a, i);
        const second = pick(b, i);
        const out = new Float32Array(first.length + second.length);
        out.set(first, 0);
        out.set(second, first.length);
        return out;
    });
    return { sampleRate: a.sampleRate, channels };
}

/** Highest absolute sample value across channels; 1 is full scale. */
export function peakLevel(pcm: Pcm): number {
    let peak = 0;
    for (const channel of pcm.channels) {
        for (let i = 0; i < channel.length; i++) {
            const value = Math.abs(channel[i]);
            if (value > peak) peak = value;
        }
    }
    return peak;
}

export interface SilenceOptions {
    /** Level in dBFS under which a stretch counts as silence. */
    thresholdDb: number;
    /** Silent stretches shorter than this, in seconds, are kept. */
    minSilence: number;
    /** Silence left at each side of a removed stretch, in seconds, so speech does not sound clipped. */
    padding: number;
}

export const DEFAULT_SILENCE: SilenceOptions = { thresholdDb: -45, minSilence: 0.5, padding: 0.1 };

const WINDOW_SECONDS = 0.01;

/** The frame ranges that stay when silent stretches are taken out. Silence at the very start and end keeps padding only on its inner side. */
export function silenceKeepRanges(pcm: Pcm, options: SilenceOptions): Array<{ from: number; to: number }> {
    const length = frameCount(pcm);
    const window = Math.max(1, Math.round(pcm.sampleRate * WINDOW_SECONDS));
    const limit = 10 ** (options.thresholdDb / 20);
    const minFrames = Math.round(options.minSilence * pcm.sampleRate);
    const pad = Math.round(options.padding * pcm.sampleRate);

    const removed: Array<{ from: number; to: number }> = [];
    let runStart = -1;
    const closeRun = (runEnd: number) => {
        if (runStart < 0) return;
        if (runEnd - runStart >= minFrames) {
            const from = runStart === 0 ? 0 : runStart + pad;
            const to = runEnd === length ? length : runEnd - pad;
            if (to > from) removed.push({ from, to });
        }
        runStart = -1;
    };

    for (let start = 0; start < length; start += window) {
        const end = Math.min(length, start + window);
        let loud = false;
        for (const channel of pcm.channels) {
            for (let i = start; i < end && !loud; i++) if (Math.abs(channel[i]) > limit) loud = true;
            if (loud) break;
        }
        if (loud) closeRun(start);
        else if (runStart < 0) runStart = start;
    }
    closeRun(length);

    const kept: Array<{ from: number; to: number }> = [];
    let cursor = 0;
    for (const gap of removed) {
        if (gap.from > cursor) kept.push({ from: cursor, to: gap.from });
        cursor = gap.to;
    }
    if (cursor < length) kept.push({ from: cursor, to: length });
    return kept;
}

/** The audio with long silent stretches taken out. */
export function removeSilence(pcm: Pcm, options: SilenceOptions): Pcm {
    const kept = silenceKeepRanges(pcm, options);
    const total = kept.reduce((sum, range) => sum + range.to - range.from, 0);
    return mapChannels(pcm, (channel) => {
        const out = new Float32Array(total);
        let offset = 0;
        for (const range of kept) {
            out.set(channel.subarray(range.from, range.to), offset);
            offset += range.to - range.from;
        }
        return out;
    });
}

/** Interleaves the channels into a new buffer, the layout raw PCM files use. Never shares memory with `pcm`. */
export function interleave(pcm: Pcm): Float32Array {
    const length = frameCount(pcm);
    const count = pcm.channels.length;
    if (count === 1) return pcm.channels[0].slice();
    const out = new Float32Array(length * count);
    for (let c = 0; c < count; c++) {
        const channel = pcm.channels[c];
        for (let i = 0; i < length; i++) out[i * count + c] = channel[i];
    }
    return out;
}

/** Splits interleaved samples back into channels. */
export function deinterleave(samples: Float32Array, count: number, sampleRate: number): Pcm {
    const length = Math.floor(samples.length / count);
    const channels = Array.from({ length: count }, () => new Float32Array(length));
    for (let i = 0; i < length; i++) for (let c = 0; c < count; c++) channels[c][i] = samples[i * count + c];
    return { sampleRate, channels };
}
