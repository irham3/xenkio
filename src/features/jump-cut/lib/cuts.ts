export interface Range {
    start: number;
    end: number;
}

export interface SilenceSettings {
    /** Louder than this counts as sound, in dB below full scale. */
    thresholdDb: number;
    /** Quiet stretches shorter than this stay in, in seconds. */
    minSilence: number;
    /** Sound kept on each side of speech, in seconds. */
    margin: number;
}

export const DEFAULT_SETTINGS: SilenceSettings = { thresholdDb: -35, minSilence: 0.5, margin: 0.1 };

const WINDOW_SECONDS = 0.01;
const SHORTEST_CUT = 0.05;
const FADE_SECONDS = 0.01;

/** Whether the loudest channel stays under the threshold, per window. */
function quietWindows(channels: Float32Array[], size: number, thresholdDb: number): boolean[] {
    const limit = 10 ** (thresholdDb / 10);
    const length = channels[0]?.length ?? 0;
    return Array.from({ length: Math.ceil(length / size) }, (_, window) => {
        const from = window * size;
        const to = Math.min(length, from + size);
        return channels.every((samples) => {
            let sum = 0;
            for (let i = from; i < to; i++) sum += samples[i] * samples[i];
            return sum / (to - from) < limit;
        });
    });
}

/** The stretches to cut out. The margin is taken off every side that touches sound. */
export function findSilences(channels: Float32Array[], sampleRate: number, settings: SilenceSettings): Range[] {
    const size = Math.max(1, Math.round(sampleRate * WINDOW_SECONDS));
    const quiet = quietWindows(channels, size, settings.thresholdDb);
    const duration = (channels[0]?.length ?? 0) / sampleRate;
    const found: Range[] = [];
    let from = -1;
    for (let window = 0; window <= quiet.length; window++) {
        if (quiet[window]) {
            if (from < 0) from = window;
            continue;
        }
        if (from < 0) continue;
        const start = (from * size) / sampleRate;
        const end = Math.min(duration, (window * size) / sampleRate);
        from = -1;
        if (end - start < settings.minSilence) continue;
        const cut = {
            start: start > 0 ? start + settings.margin : 0,
            end: end < duration ? end - settings.margin : duration,
        };
        if (cut.end - cut.start >= SHORTEST_CUT) found.push(cut);
    }
    return found;
}

/** What is left after the cuts, as video frame ranges with the end frame excluded. */
export function keptFrames(cuts: Range[], duration: number, frameRate: number): Range[] {
    const total = Math.round(duration * frameRate);
    const kept: Range[] = [];
    let next = 0;
    for (const cut of cuts) {
        const start = Math.min(total, Math.ceil(cut.start * frameRate));
        const end = Math.min(total, Math.floor(cut.end * frameRate));
        if (end <= start) continue;
        if (start > next) kept.push({ start: next, end: start });
        next = end;
    }
    if (total > next) kept.push({ start: next, end: total });
    return kept;
}

/** The sound of the kept frames, joined, with a short fade at every join so it does not click. */
export function cutAudio(
    channels: Float32Array[],
    sampleRate: number,
    kept: Range[],
    frameRate: number,
): Float32Array<ArrayBuffer>[] {
    const sample = (frame: number) => Math.round((frame / frameRate) * sampleRate);
    const length = kept.reduce((sum, range) => sum + sample(range.end) - sample(range.start), 0);
    const fade = Math.round(sampleRate * FADE_SECONDS);
    return channels.map((source) => {
        const out = new Float32Array(length);
        let at = 0;
        kept.forEach((range, index) => {
            const size = sample(range.end) - sample(range.start);
            // The sound can end a little before the picture; what is missing stays silent.
            out.set(source.subarray(sample(range.start), sample(range.start) + size), at);
            const ramp = Math.min(fade, size >> 1);
            for (let i = 0; i < ramp; i++) {
                const gain = i / ramp;
                if (index > 0) out[at + i] *= gain;
                if (index < kept.length - 1) out[at + size - 1 - i] *= gain;
            }
            at += size;
        });
        return out;
    });
}

/** The ffmpeg filter that keeps exactly those frames and closes the gaps between them. */
export function videoFilter(kept: Range[], frameRate: number): string {
    const chosen = kept.map((range) => `between(n,${range.start},${range.end - 1})`).join('+');
    return `fps=${frameRate},select='${chosen}',setpts=N/(${frameRate}*TB),scale=trunc(iw/2)*2:trunc(ih/2)*2`;
}
