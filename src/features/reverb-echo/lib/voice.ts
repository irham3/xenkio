import { integratedLoudness } from '@/features/audio-editor/lib/loudness';
import { frameCount, type Pcm } from '@/features/audio-editor/lib/pcm';

/** Level the studio voice stage was tuned at, in LUFS. */
const STUDIO_INPUT_LUFS = -16.8;
/** A channel this much quieter than the other is a copy or a stray, not part of a stereo picture. */
const SIDE_CHANNEL_DB = 3;
/** Channels this alike carry the same sound. */
const SAME_SOUND = 0.98;

function channelStats(a: Float32Array, b: Float32Array) {
    let aa = 0;
    let bb = 0;
    let ab = 0;
    for (let i = 0; i < a.length; i++) {
        aa += a[i] * a[i];
        bb += b[i] * b[i];
        ab += a[i] * b[i];
    }
    return { aa, bb, correlation: aa > 0 && bb > 0 ? ab / Math.sqrt(aa * bb) : 1 };
}

/**
 * A voice recorded on one microphone often arrives as two channels where one is a quieter copy or nearly silent.
 * Such a file is reduced to its louder channel, so the voice sits in the centre and the reverb gives the width.
 * Real stereo (music, two microphones) is kept as it is.
 */
export function pickVoiceChannel(pcm: Pcm): Pcm {
    if (pcm.channels.length !== 2 || frameCount(pcm) === 0) return pcm;
    const [left, right] = pcm.channels;
    const { aa, bb, correlation } = channelStats(left, right);
    const louder = aa >= bb ? left : right;
    const quieter = Math.min(aa, bb);
    const gapDb = quieter > 0 ? 10 * Math.log10(Math.max(aa, bb) / quieter) : Infinity;
    if (gapDb < SIDE_CHANNEL_DB && correlation < SAME_SOUND) return pcm;
    return { sampleRate: pcm.sampleRate, channels: [louder] };
}

/** Gain that brings the sound to the level the studio voice stage expects; 1 when it cannot be measured. */
export function studioLevelGain(pcm: Pcm): number {
    const lufs = integratedLoudness(pcm.channels, pcm.sampleRate);
    if (lufs === null || !Number.isFinite(lufs)) return 1;
    return Math.min(30, Math.max(0.05, 10 ** ((STUDIO_INPUT_LUFS - lufs) / 20)));
}
