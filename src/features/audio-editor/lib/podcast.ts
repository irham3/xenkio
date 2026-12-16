/**
 * The one-click podcast preset, made of the editor's own steps: noise reduction (RNNoise), a gentle compressor,
 * then two-pass loudness normalisation to the podcast target.
 */
import { studioLevelGain } from '@/features/reverb-echo/lib/voice';
import { untilAborted } from '@/features/video-compressor/lib/ffmpeg';
import { assertDownloaded } from '@/lib/downloads';
import { reduceNoise } from './denoise';
import { normalizeLoudness, type EngineJob } from './engine';
import { frameCount, type Pcm } from './pcm';

export const PODCAST_LUFS = -16;

/**
 * Evens out loud and quiet words. The sound is first brought to the level the threshold was chosen for (that of
 * the reverb tool's studio voice stage), so a quiet recording is compressed as much as a loud one.
 */
async function compress(pcm: Pcm, signal: AbortSignal): Promise<Pcm> {
    const context = new OfflineAudioContext(pcm.channels.length, frameCount(pcm), pcm.sampleRate);
    const buffer = context.createBuffer(pcm.channels.length, frameCount(pcm), pcm.sampleRate);
    pcm.channels.forEach((samples, index) => buffer.copyToChannel(samples, index));
    const source = new AudioBufferSourceNode(context, { buffer });
    source
        .connect(new GainNode(context, { gain: studioLevelGain(pcm) }))
        .connect(
            new DynamicsCompressorNode(context, { threshold: -20, ratio: 2, knee: 6, attack: 0.015, release: 0.25 }),
        )
        .connect(context.destination);
    source.start();
    const rendered = await untilAborted(context.startRendering(), signal);
    return { sampleRate: pcm.sampleRate, channels: pcm.channels.map((_, i) => rendered.getChannelData(i)) };
}

/** Each third of the progress bar is one step, so it only moves forward. */
const step = (job: EngineJob, index: number): EngineJob => ({
    ...job,
    onProgress: (ratio) => job.onProgress((index + ratio) / 3),
});

export async function makePodcast(pcm: Pcm, job: EngineJob): Promise<Pcm> {
    // Both downloads are checked first, so a missing one does not waste a minute of noise reduction
    await assertDownloaded('rnnoise');
    await assertDownloaded('ffmpeg');
    const clean = await reduceNoise(pcm, null, step(job, 0));
    const even = await compress(clean, job.signal);
    return normalizeLoudness(even, PODCAST_LUFS, step(job, 2));
}
