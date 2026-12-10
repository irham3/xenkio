import {
    AudioSample,
    AudioSampleSource,
    BufferTarget,
    OggOutputFormat,
    Output,
    Quality,
    canEncodeAudio,
} from 'mediabunny';
import { frameCount, type Pcm } from './pcm';

const OPUS_RATE = 48_000;
/** Frames handed to the encoder at a time, so a long clip never needs a second full copy in memory. */
const CHUNK_FRAMES = OPUS_RATE * 4;

/**
 * Encodes Ogg Opus with the browser's own encoder (WebCodecs). Returns null where the browser has no Opus encoder,
 * so the caller can fall back to ffmpeg.
 */
export async function encodeOpusInBrowser(
    pcm: Pcm,
    kbps: number,
    signal: AbortSignal,
    onProgress: (ratio: number) => void,
): Promise<Blob | null> {
    if (typeof AudioEncoder === 'undefined') return null;
    const channels = pcm.channels.length;
    const bitrate = kbps * 1000;
    if (!(await canEncodeAudio('opus', { numberOfChannels: channels, sampleRate: OPUS_RATE, bitrate }))) return null;

    const target = new BufferTarget();
    const output = new Output({ format: new OggOutputFormat(), target });
    const source = new AudioSampleSource({
        codec: 'opus',
        // A bare number would be read as a quality level, not as bits per second.
        quality: new Quality({ bitrate }),
        transform: pcm.sampleRate === OPUS_RATE ? undefined : { sampleRate: OPUS_RATE },
    });
    output.addAudioTrack(source);
    await output.start();
    try {
        const length = frameCount(pcm);
        for (let from = 0; from < length; from += CHUNK_FRAMES) {
            signal.throwIfAborted();
            const to = Math.min(length, from + CHUNK_FRAMES);
            const planar = new Float32Array((to - from) * channels);
            pcm.channels.forEach((channel, c) => planar.set(channel.subarray(from, to), c * (to - from)));
            const sample = new AudioSample({
                data: planar,
                format: 'f32-planar',
                numberOfChannels: channels,
                sampleRate: pcm.sampleRate,
                timestamp: from / pcm.sampleRate,
            });
            await source.add(sample);
            sample.close();
            onProgress(to / length);
        }
        await output.finalize();
    } catch (err) {
        await output.cancel();
        throw err;
    }
    if (!target.buffer) return null;
    return new Blob([target.buffer], { type: 'audio/ogg' });
}
