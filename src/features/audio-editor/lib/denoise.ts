import { assertDownloaded } from '@/lib/downloads';
import type { DenoiseReply, DenoiseRequest } from './denoise.worker';
import type { EngineJob } from './engine';
import type { Pcm } from './pcm';
import { toFrames, type Region } from './region';

/** RNNoise works on 48 kHz audio only. */
const RATE = 48000;

async function resample(channels: Float32Array<ArrayBuffer>[], from: number, to: number) {
    if (from === to) return channels;
    const length = Math.max(1, Math.round((channels[0].length * to) / from));
    const context = new OfflineAudioContext(channels.length, length, to);
    const buffer = context.createBuffer(channels.length, channels[0].length, from);
    channels.forEach((channel, i) => buffer.copyToChannel(channel, i));
    const source = new AudioBufferSourceNode(context, { buffer });
    source.connect(context.destination);
    source.start();
    const rendered = await context.startRendering();
    return channels.map((_, i) => rendered.getChannelData(i));
}

function runWorker(channels: Float32Array[], job: EngineJob): Promise<Float32Array<ArrayBuffer>[]> {
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL('./denoise.worker.ts', import.meta.url), { type: 'module' });
        const failed = new Error('Noise reduction failed. Reload the page and try again.');
        const finish = (settle: () => void) => {
            job.signal.removeEventListener('abort', onAbort);
            worker.terminate();
            settle();
        };
        const onAbort = () => finish(() => reject(new DOMException('Cancelled', 'AbortError')));
        job.signal.addEventListener('abort', onAbort);
        worker.onerror = () => finish(() => reject(failed));
        worker.onmessage = ({ data }: MessageEvent<DenoiseReply>) => {
            if (data.type === 'progress') job.onProgress(data.progress);
            else if (data.type === 'done') finish(() => resolve(data.channels));
            else finish(() => reject(failed));
        };
        const request: DenoiseRequest = { channels };
        worker.postMessage(request);
    });
}

/** Takes steady noise (hiss, hum, room noise) out of speech, in `region` or everywhere. The length does not change. */
export async function reduceNoise(pcm: Pcm, region: Region | null, job: EngineJob): Promise<Pcm> {
    const length = pcm.channels[0].length;
    const { from, to } = region ? toFrames(region, pcm.sampleRate, length) : { from: 0, to: length };
    if (to <= from) return pcm;
    await assertDownloaded('rnnoise');
    const part = pcm.channels.map((channel) => channel.slice(from, to));
    const cleaned = await resample(
        await runWorker(await resample(part, pcm.sampleRate, RATE), job),
        RATE,
        pcm.sampleRate,
    );
    job.signal.throwIfAborted();
    const channels = pcm.channels.map((channel, i) => {
        const next = channel.slice();
        next.set(cleaned[i].subarray(0, to - from), from);
        return next;
    });
    return { sampleRate: pcm.sampleRate, channels };
}
