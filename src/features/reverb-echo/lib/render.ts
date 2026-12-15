import { untilAborted } from '@/features/video-compressor/lib/ffmpeg';
import { integratedLoudness } from '@/features/audio-editor/lib/loudness';
import { frameCount, type Pcm } from '@/features/audio-editor/lib/pcm';
import { createChain, createSpace } from './chain';
import { limitPeaks } from './limiter';
import { tailSeconds, type EffectSettings } from './settings';

/** Loudness of the finished sound, as streaming services and social video expect, in LUFS. */
export const TARGET_LUFS = -14;
/** Highest peak of the finished sound, in dBFS. */
export const CEILING_DB = -1.5;
/** The very end fades out, so a cut tail never stops with a click. */
const END_FADE = 0.4;

export interface RenderOptions {
    /** Make room after the sound for the reverb and echo to fade. */
    keepTail: boolean;
    /** Gain that brings the sound to the level the studio voice stage expects. */
    levelGain: number;
    /** Power spectrum of the sound, which calibrates the reverb level. */
    spectrum: Float64Array;
    /** Bring the result to `TARGET_LUFS`. */
    evenLoudness: boolean;
}

function fadeEnd(channels: Float32Array[], sampleRate: number) {
    const frames = channels[0]?.length ?? 0;
    const fade = Math.min(frames, Math.round(END_FADE * sampleRate));
    for (const channel of channels) {
        for (let i = 0; i < fade; i++) channel[frames - fade + i] *= 1 - i / fade;
    }
}

function scale(channels: Float32Array[], gain: number) {
    for (const channel of channels) for (let i = 0; i < channel.length; i++) channel[i] *= gain;
}

/**
 * Runs the effect over the whole sound, faster than real time, and returns stereo samples. With `keepTail` the
 * result is longer than the input by the time the reverb and echo take to fade; without it the length is kept.
 * The result is brought to the target loudness when asked and its peaks are always held under the ceiling.
 */
export async function renderEffect(
    pcm: Pcm,
    settings: EffectSettings,
    options: RenderOptions,
    signal: AbortSignal,
): Promise<Pcm> {
    const frames = frameCount(pcm);
    const tail = options.keepTail ? Math.ceil(tailSeconds(settings) * pcm.sampleRate) : 0;
    const context = new OfflineAudioContext(2, frames + tail, pcm.sampleRate);
    const buffer = context.createBuffer(pcm.channels.length, frames, pcm.sampleRate);
    pcm.channels.forEach((samples, index) => buffer.copyToChannel(samples, index));
    const source = new AudioBufferSourceNode(context, { buffer });
    const chain = createChain(context, settings, createSpace(context, settings, options.spectrum), options.levelGain);
    source.connect(chain.input);
    chain.output.connect(context.destination);
    source.start();

    // A render cannot be stopped from outside; Cancel lets go of it and its result is dropped
    const rendered = await untilAborted(context.startRendering(), signal);
    const channels = [rendered.getChannelData(0), rendered.getChannelData(1)];
    fadeEnd(channels, rendered.sampleRate);
    if (options.evenLoudness) {
        const lufs = integratedLoudness(channels, rendered.sampleRate);
        if (lufs !== null && Number.isFinite(lufs)) scale(channels, 10 ** ((TARGET_LUFS - lufs) / 20));
    }
    limitPeaks(channels, rendered.sampleRate, CEILING_DB);
    return { sampleRate: rendered.sampleRate, channels };
}
