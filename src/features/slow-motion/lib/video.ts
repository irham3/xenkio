import {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    CanvasSink,
    CanvasSource,
    EncodedAudioPacketSource,
    EncodedPacketSink,
    Input,
    Mp4OutputFormat,
    Output,
    QUALITY_HIGH,
    getFirstEncodableVideoCodec,
    type InputAudioTrack,
    type InputVideoTrack,
} from 'mediabunny';
import { LIMITS, MIN_SECONDS } from '../constants';
import type { Backend, ModelId, OutputFrame, SpeedPlan, VideoInfo, WorkerRequest, WorkerResponse } from '../types';
import { workSize } from './limits';
import { slowFrames, smoothFrames, smoothTail } from './schedule';

const UNREADABLE = 'This video could not be read. Try an MP4, MOV or WebM file.';
const UNSUPPORTED = 'This browser cannot edit video. Use a recent Chrome, Edge, Safari or Firefox.';

export const openVideo = (file: File) => new Input({ source: new BlobSource(file), formats: ALL_FORMATS });

async function videoTrack(input: Input): Promise<InputVideoTrack> {
    if (typeof VideoDecoder === 'undefined' || typeof VideoEncoder === 'undefined') throw new Error(UNSUPPORTED);
    const track = await input.getPrimaryVideoTrack().catch(() => null);
    if (!track || !(await track.canDecode())) throw new Error(UNREADABLE);
    return track;
}

export async function probeVideo(file: File): Promise<VideoInfo> {
    const input = openVideo(file);
    try {
        const track = await videoTrack(input);
        const [duration, stats, audio] = await Promise.all([
            input.computeDuration(),
            track.computePacketStats(120),
            input.getPrimaryAudioTrack().catch(() => null),
        ]);
        const fps =
            Number.isFinite(stats.averagePacketRate) && stats.averagePacketRate > 0 ? stats.averagePacketRate : 30;
        return { width: track.displayWidth, height: track.displayHeight, duration, fps, hasAudio: audio !== null };
    } finally {
        input.dispose();
    }
}

export interface Run {
    file: File;
    info: VideoInfo;
    plan: SpeedPlan;
    model: ModelId;
    backend: Backend;
    /** The range, in seconds from the start of the video. */
    from: number;
    to: number;
    signal: AbortSignal;
    onDownload: (loaded: number, total: number) => void;
    /** `share` is how far along the range is, 0 to 1. */
    onProgress: (share: number) => void;
}

export interface Made {
    blob: Blob;
    width: number;
    height: number;
    frames: number;
    seconds: number;
    /** Scene cuts that were held instead of blended. */
    cuts: number;
    keptSound: boolean;
}

interface Source {
    time: number;
    rgba: Uint8ClampedArray<ArrayBuffer>;
}

/** Sends frames to the model's worker and gives the new ones back, one pair at a time. */
class Interpolator {
    private readonly worker = new Worker(new URL('./interpolate.worker.ts', import.meta.url), { type: 'module' });
    private nextId = 0;

    stop() {
        this.worker.terminate();
    }

    private listen<T extends WorkerResponse['type']>(
        type: T,
        signal: AbortSignal,
        onOther?: (message: WorkerResponse) => void,
        id?: number,
    ) {
        return new Promise<Extract<WorkerResponse, { type: T }>>((resolve, reject) => {
            const abort = () => reject(signal.reason);
            signal.addEventListener('abort', abort, { once: true });
            this.worker.onerror = () => reject(new Error('The model stopped. Close other tabs and try again.'));
            this.worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
                if (data.type === 'error') reject(new Error(data.message));
                else if (data.type === type && (data.type !== 'pair' || data.id === id)) {
                    signal.removeEventListener('abort', abort);
                    resolve(data as Extract<WorkerResponse, { type: T }>);
                } else onOther?.(data);
            };
        });
    }

    async load(model: ModelId, backend: Backend, signal: AbortSignal, onDownload: Run['onDownload']) {
        const ready = this.listen('ready', signal, (message) => {
            if (message.type === 'download') onDownload(message.loaded, message.total);
        });
        this.post({ type: 'init', model, backend });
        return (await ready).backend;
    }

    async pair(a: Source, b: Source, times: number[], size: { width: number; height: number }, signal: AbortSignal) {
        const id = this.nextId++;
        const reply = this.listen('pair', signal, undefined, id);
        const copyA = a.rgba.slice().buffer;
        const copyB = b.rgba.slice().buffer;
        this.post({ type: 'pair', id, ...size, a: copyA, b: copyB, times }, [copyA, copyB]);
        return reply;
    }

    private post(request: WorkerRequest, transfer: Transferable[] = []) {
        this.worker.postMessage(request, transfer);
    }
}

/**
 * Copies the sound of the range into the result, shifted to start at zero where the picture starts. Returns the
 * copy to run alongside the picture, or null where the sound cannot go into an MP4 as it is.
 */
async function prepareSound(input: Input, output: Output, from: number, to: number) {
    const track: InputAudioTrack | null = await input.getPrimaryAudioTrack().catch(() => null);
    if (!track?.codec || !output.format.getSupportedAudioCodecs().includes(track.codec)) return null;
    const config = await track.getDecoderConfig();
    if (!config) return null;
    const codec = track.codec;
    const source = new EncodedAudioPacketSource(codec);
    output.addAudioTrack(source);
    return async (pictureStart: Promise<number>) => {
        const sink = new EncodedPacketSink(track);
        const [begin, first] = await Promise.all([pictureStart, sink.getPacket(from)]);
        if (!first) return;
        let meta: { decoderConfig: AudioDecoderConfig } | undefined = { decoderConfig: config };
        for await (const packet of sink.packets(first)) {
            if (packet.timestamp >= to) break;
            if (packet.timestamp < begin) continue;
            await source.add(packet.clone({ timestamp: packet.timestamp - begin }), meta);
            meta = undefined;
        }
    };
}

/** Writes the range as an MP4 with the new frames in it. */
export async function makeVideo(run: Run): Promise<Made> {
    const { file, info, plan, model, from, to, signal } = run;
    if (to - from < MIN_SECONDS) throw new Error('Choose a range of at least half a second.');
    const input = openVideo(file);
    const interpolator = new Interpolator();
    let output: Output | null = null;
    try {
        const track = await videoTrack(input);
        const backend = await interpolator.load(model, run.backend, signal, run.onDownload);
        if ((to - from) * info.fps > LIMITS[backend].maxFrames + 1) {
            throw new Error(
                `Your graphics card could not run the model, and the processor takes only short clips: up to ${LIMITS[backend].maxFrames} frames. Choose a shorter range and try again.`,
            );
        }
        const size = workSize(info.width, info.height, backend);
        const codec = await getFirstEncodableVideoCodec(['avc', 'vp9', 'av1', 'hevc'], size);
        if (!codec) throw new Error(UNSUPPORTED);

        const first = await track.getFirstTimestamp();
        const sink = new CanvasSink(track, { ...size, fit: 'fill', poolSize: 3 });
        const canvas = document.createElement('canvas');
        canvas.width = size.width;
        canvas.height = size.height;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) throw new Error('This browser could not make a canvas.');

        const target = new BufferTarget();
        output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
        const video = new CanvasSource(canvas, { codec, quality: QUALITY_HIGH });
        output.addVideoTrack(video, plan.kind === 'smooth' ? { frameRate: plan.fps } : {});
        const sound = plan.kind === 'smooth' ? await prepareSound(input, output, first + from, first + to) : null;
        await output.start();

        let begin = 0;
        let pictureStart: (time: number) => void = () => undefined;
        const started = new Promise<number>((resolve) => {
            pictureStart = resolve;
        });
        const soundCopy = sound?.(started);

        const write = async (rgba: Uint8ClampedArray<ArrayBuffer>, frame: OutputFrame) => {
            context.putImageData(new ImageData(rgba, size.width, size.height), 0, 0);
            await video.add(frame.time, frame.duration);
        };
        const framesFor = (a: Source, b: Source, next: number) =>
            plan.kind === 'slow'
                ? { frames: slowFrames(a.time, b.time, plan.factor, begin), next }
                : smoothFrames(a.time, b.time, begin, plan.fps, next);

        let written = 0;
        let cuts = 0;
        let next = 0;
        let gap = 1 / info.fps;
        let previous: Source | null = null;
        for await (const wrapped of sink.canvases(first + from, first + to)) {
            signal.throwIfAborted();
            context.drawImage(wrapped.canvas, 0, 0, size.width, size.height);
            const current: Source = {
                time: wrapped.timestamp,
                rgba: context.getImageData(0, 0, size.width, size.height).data,
            };
            if (!previous) {
                begin = current.time;
                pictureStart(begin);
                previous = current;
                continue;
            }
            const step = framesFor(previous, current, next);
            next = step.next;
            gap = current.time - previous.time;
            const times = step.frames.filter((frame) => frame.t > 0).map((frame) => frame.t);
            const reply = times.length > 0 ? interpolator.pair(previous, current, times, size, signal) : null;
            let made: ArrayBuffer[] | null = null;
            let index = 0;
            for (const frame of step.frames) {
                if (frame.t === 0 || !reply) {
                    await write(previous.rgba, frame);
                } else {
                    if (!made) {
                        const answer = await reply;
                        made = answer.frames;
                        if (answer.cut) cuts++;
                    }
                    await write(new Uint8ClampedArray(made[index++]), frame);
                }
                written++;
            }
            run.onProgress(Math.min(1, (current.time - begin) / Math.max(to - from, 0.001)));
            previous = current;
        }
        if (!previous) {
            pictureStart(first + from);
            throw new Error('No frames were found in this range.');
        }
        const final: OutputFrame[] =
            plan.kind === 'slow'
                ? [{ t: 0, time: (previous.time - begin) * plan.factor, duration: gap }]
                : smoothTail(previous.time, begin, plan.fps, next);
        for (const frame of final) {
            await write(previous.rgba, frame);
            written++;
        }
        await soundCopy;
        await output.finalize();
        if (!target.buffer) throw new Error('The video came out empty.');
        const end = final.at(-1);
        return {
            blob: new Blob([target.buffer], { type: 'video/mp4' }),
            width: size.width,
            height: size.height,
            frames: written,
            seconds: end ? end.time + end.duration : 0,
            cuts,
            keptSound: sound !== null,
        };
    } catch (error) {
        await output?.cancel().catch(() => undefined);
        throw error;
    } finally {
        interpolator.stop();
        input.dispose();
    }
}
