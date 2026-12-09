import type { ExportFormat } from './formats';

export const MIN_SPEED = 0.5;
export const MAX_SPEED = 2;

/** Integrated loudness targets offered, in LUFS. */
export const LOUDNESS_TARGETS = [
    { lufs: -14, label: 'Streaming', hint: 'Spotify, YouTube' },
    { lufs: -16, label: 'Podcast', hint: 'Apple Podcasts, speech' },
    { lufs: -23, label: 'Broadcast', hint: 'EBU R128 TV and radio' },
] as const;

export type LoudnessTarget = (typeof LOUDNESS_TARGETS)[number]['lufs'];

/** True peak ceiling and loudness range used with every target. */
const TRUE_PEAK = -1.5;
const LOUDNESS_RANGE = 11;

/** Arguments that read raw interleaved 32-bit float samples from `path`. */
export function rawInputArgs(path: string, sampleRate: number, channels: number): string[] {
    return ['-f', 'f32le', '-ar', String(sampleRate), '-ac', String(channels), '-i', path];
}

/** Arguments that write raw interleaved 32-bit float samples at `sampleRate` to `path`. */
export function rawOutputArgs(path: string, sampleRate: number): string[] {
    return ['-ar', String(sampleRate), '-f', 'f32le', '-c:a', 'pcm_f32le', '-y', path];
}

/** Tempo change that keeps the pitch. One `atempo` covers 0.5 to 2. */
export function speedFilter(rate: number): string {
    if (!Number.isFinite(rate) || rate < MIN_SPEED || rate > MAX_SPEED) {
        throw new RangeError(`Speed must be between ${MIN_SPEED} and ${MAX_SPEED}.`);
    }
    return `atempo=${Number(rate.toFixed(3))}`;
}

const loudnormBase = (target: LoudnessTarget) => `loudnorm=I=${target}:TP=${TRUE_PEAK}:LRA=${LOUDNESS_RANGE}`;

/** First loudnorm pass: measures only, and prints the numbers as JSON to the log. */
export function loudnormMeasureFilter(target: LoudnessTarget): string {
    return `${loudnormBase(target)}:print_format=json`;
}

/** What the first pass measured, as loudnorm prints it. */
export interface LoudnormMeasurement {
    input_i: string;
    input_tp: string;
    input_lra: string;
    input_thresh: string;
    target_offset: string;
}

const MEASURED_KEYS: Array<keyof LoudnormMeasurement> = [
    'input_i',
    'input_tp',
    'input_lra',
    'input_thresh',
    'target_offset',
];

/**
 * Finds loudnorm's JSON block in ffmpeg's log. Null when it is missing or the audio is silent (the loudness is
 * `-inf`), since a second pass cannot work from that.
 */
export function parseLoudnorm(log: string): LoudnormMeasurement | null {
    const start = log.lastIndexOf('{');
    const end = log.lastIndexOf('}');
    if (start < 0 || end < start) return null;
    let data: Record<string, unknown>;
    try {
        data = JSON.parse(log.slice(start, end + 1)) as Record<string, unknown>;
    } catch {
        return null;
    }
    const values = MEASURED_KEYS.map((key) => data[key]);
    if (!values.every((value) => typeof value === 'string' && Number.isFinite(Number(value)))) return null;
    return Object.fromEntries(MEASURED_KEYS.map((key, i) => [key, values[i]])) as unknown as LoudnormMeasurement;
}

/** Second loudnorm pass: applies one steady gain (linear mode) from the measured values where it can. */
export function loudnormApplyFilter(target: LoudnessTarget, measured: LoudnormMeasurement): string {
    return [
        loudnormBase(target),
        `measured_I=${measured.input_i}`,
        `measured_TP=${measured.input_tp}`,
        `measured_LRA=${measured.input_lra}`,
        `measured_thresh=${measured.input_thresh}`,
        `offset=${measured.target_offset}`,
        'linear=true',
        'print_format=summary',
    ].join(':');
}

/** Encoder arguments for a lossy or FLAC export. WAV never goes through ffmpeg. */
export function encodeArgs(format: Exclude<ExportFormat, 'wav'>, bitrateKbps: number, sampleRate: number): string[] {
    switch (format) {
        case 'mp3':
            return ['-c:a', 'libmp3lame', '-b:a', `${bitrateKbps}k`];
        case 'm4a':
            return ['-c:a', 'aac', '-b:a', `${bitrateKbps}k`, '-movflags', '+faststart'];
        case 'ogg':
            // ffmpeg's own Opus encoder: the build's libopus crashes. It only takes 48 kHz.
            return [
                '-c:a',
                'opus',
                '-strict',
                '-2',
                '-b:a',
                `${bitrateKbps}k`,
                ...(sampleRate === 48_000 ? [] : ['-ar', '48000']),
            ];
        case 'flac':
            return ['-c:a', 'flac', '-sample_fmt', 's16'];
    }
}
