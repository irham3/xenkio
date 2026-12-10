import {
    ALL_FORMATS,
    AudioSample,
    BlobSource,
    BufferTarget,
    CanvasSink,
    Conversion,
    ConversionCanceledError,
    EncodedPacketSink,
    Input,
    Mp4OutputFormat,
    Output,
    QUALITY_HIGH,
    StreamTarget,
    WebMOutputFormat,
    getFirstEncodableAudioCodec,
    getFirstEncodableVideoCodec,
    type ConversionAudioOptions,
    type ConversionVideoOptions,
    type InputVideoTrack,
    type VideoSample,
} from 'mediabunny';
import { scratchFile } from '@/lib/scratch-file';
import type { Edit, ExportResult, SourceInfo } from '../types';
import {
    activeCrop,
    editFrame,
    outputDimensions,
    outputDuration,
    outputName,
    planLossless,
    transformFor,
} from './plan';
import { TimeStretcher } from './time-stretch';

const UNREADABLE = 'This video could not be read. Try an MP4, MOV, WebM or MKV file.';
const MIME: Record<Edit['format'], string> = { mp4: 'video/mp4', webm: 'video/webm' };

function openInput(file: Blob): Input {
    return new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
}

async function listKeyframes(track: InputVideoTrack): Promise<number[]> {
    const sink = new EncodedPacketSink(track);
    const times: number[] = [];
    let packet = await sink.getFirstPacket({ metadataOnly: true });
    if (packet && packet.type !== 'key') packet = await sink.getNextKeyPacket(packet, { metadataOnly: true });
    while (packet) {
        times.push(packet.timestamp);
        packet = await sink.getNextKeyPacket(packet, { metadataOnly: true });
    }
    return times;
}

/** Reads what the editor needs to know without decoding the video. Throws an Error with a user-facing message. */
export async function probe(file: File): Promise<SourceInfo> {
    const input = openInput(file);
    try {
        const [video, audio, duration] = await Promise.all([
            input.getPrimaryVideoTrack(),
            input.getPrimaryAudioTrack(),
            input.computeDuration(),
        ]).catch(() => {
            throw new Error(UNREADABLE);
        });
        if (!video) throw new Error('This file has no video track. Choose a video file.');
        if (!Number.isFinite(duration) || duration <= 0) throw new Error(UNREADABLE);
        const [stats, keyframes] = await Promise.all([video.computePacketStats(120), listKeyframes(video)]);
        return {
            name: file.name,
            size: file.size,
            duration,
            width: video.displayWidth,
            height: video.displayHeight,
            frameRate: stats.averagePacketRate || 30,
            hasAudio: audio !== null,
            videoCodec: video.codec,
            audioCodec: audio?.codec ?? null,
            keyframes,
        };
    } finally {
        input.dispose();
    }
}

/** Thrown when this browser cannot encode the chosen format, so the caller can use ffmpeg instead. */
export class NoEncoderError extends Error {}

interface Job {
    signal: AbortSignal;
    onProgress: (ratio: number) => void;
}

async function run(conversion: Conversion, { signal, onProgress }: Job) {
    conversion.onProgress = (ratio) => onProgress(Math.max(0, Math.min(1, ratio)));
    const stop = () => void conversion.cancel();
    signal.addEventListener('abort', stop, { once: true });
    try {
        await conversion.execute();
    } catch (err) {
        if (err instanceof ConversionCanceledError) signal.throwIfAborted();
        throw err;
    } finally {
        signal.removeEventListener('abort', stop);
    }
}

/** Writes the output to disk as it is made, so its size is not bound by memory; in memory where it cannot. */
async function makeOutput(format: Edit['format']) {
    const scratch = await scratchFile(format);
    const memory = new BufferTarget();
    const output = new Output({
        // An index at the front would have to be held in memory until the end.
        format:
            format === 'mp4'
                ? new Mp4OutputFormat({ fastStart: scratch ? false : 'in-memory' })
                : new WebMOutputFormat(),
        target: scratch ? new StreamTarget(scratch.writable, { chunked: true }) : memory,
    });
    let finished = false;
    return {
        output,
        async finish(): Promise<Blob> {
            const parts = scratch ? [await scratch.read()] : memory.buffer ? [memory.buffer] : [];
            const blob = new Blob(parts, { type: MIME[format] });
            if (blob.size < 100) throw new Error('The export produced an empty file.');
            finished = true;
            return blob;
        },
        async dispose(): Promise<void> {
            if (!finished) await scratch?.discard();
        },
    };
}

/** Copies the frames from a keyframe on, untouched. Returns null when a stream turns out not to be copyable. */
async function exportLossless(file: File, info: SourceInfo, edit: Edit, start: number, job: Job) {
    const input = openInput(file);
    const { output, finish, dispose } = await makeOutput(edit.format);
    try {
        const conversion = await Conversion.init({
            input,
            output,
            tracks: 'primary',
            trim: { start, end: edit.end },
            video: { rotate: edit.rotation },
            audio: edit.muted ? { discard: true } : {},
            copy: { mode: 'forced' },
            showWarnings: false,
        });
        const lost = conversion.discardedTracks.filter((entry) => entry.reason !== 'discarded_by_user');
        if (!conversion.isValid || lost.length > 0) return null;
        await run(conversion, job);
        return await finish();
    } finally {
        await dispose();
        input.dispose();
    }
}

/** Packs planar channels into a new sample at `timestamp`. */
function audioFrom(planes: Float32Array[], sampleRate: number, timestamp: number): AudioSample {
    const frames = planes[0].length;
    const data = new Float32Array(frames * planes.length);
    planes.forEach((plane, c) => data.set(plane, c * frames));
    return new AudioSample({
        data,
        format: 'f32-planar',
        numberOfChannels: planes.length,
        sampleRate,
        timestamp,
    });
}

function readPlanes(sample: AudioSample): Float32Array[] {
    return Array.from({ length: sample.numberOfChannels }, (_, plane) => {
        const out = new Float32Array(sample.numberOfFrames);
        sample.copyTo(out, { planeIndex: plane, format: 'f32-planar' });
        return out;
    });
}

/** Volume and speed for the audio track, as a per-sample step of the conversion. */
function audioProcess(edit: Edit): ConversionAudioOptions['process'] {
    if (edit.speed === 1 && edit.volume === 1) return undefined;
    let stretcher: TimeStretcher | null = null;
    let written = 0;
    return (sample) => {
        let planes = readPlanes(sample);
        if (edit.speed !== 1) {
            stretcher ??= new TimeStretcher(sample.numberOfChannels, sample.sampleRate, edit.speed);
            planes = stretcher.push(planes);
            if (planes[0].length === 0) return null;
        }
        if (edit.volume !== 1) {
            for (const plane of planes) {
                for (let i = 0; i < plane.length; i++) plane[i] = Math.max(-1, Math.min(1, plane[i] * edit.volume));
            }
        }
        const timestamp = edit.speed === 1 ? sample.timestamp : written / sample.sampleRate;
        written += planes[0].length;
        return audioFrom(planes, sample.sampleRate, timestamp);
    };
}

/** Retimes frames for a speed change, dropping frames that would come faster than the source frame rate. */
function videoProcess(edit: Edit, frameRate: number): ConversionVideoOptions['process'] {
    if (edit.speed === 1) return undefined;
    const gap = 1 / frameRate;
    let lastKept = -Infinity;
    return (sample: VideoSample) => {
        const timestamp = sample.timestamp / edit.speed;
        if (timestamp - lastKept < gap * 0.98) return null;
        lastKept = timestamp;
        sample.setTimestamp(timestamp);
        sample.setDuration(Math.max(sample.duration / edit.speed, gap));
        return sample;
    };
}

/** Re-encodes with every edit applied, on the device's encoder (hardware where available). */
async function exportReencode(file: File, info: SourceInfo, edit: Edit, job: Job): Promise<Blob> {
    if (typeof VideoEncoder === 'undefined') throw new NoEncoderError();
    const size = outputDimensions(info, edit);
    const videoCodec = await getFirstEncodableVideoCodec(
        edit.format === 'mp4' ? ['avc', 'hevc', 'vp9', 'av1'] : ['vp9', 'vp8', 'av1'],
        size,
    );
    if (!videoCodec) throw new NoEncoderError();
    let audio: ConversionAudioOptions = { discard: true };
    if (!edit.muted && info.hasAudio) {
        const audioCodec = await getFirstEncodableAudioCodec(
            edit.format === 'mp4' ? ['aac', 'opus'] : ['opus', 'vorbis'],
        );
        if (!audioCodec) throw new NoEncoderError();
        audio = { codec: audioCodec, bitrate: QUALITY_HIGH, forceTranscode: true, process: audioProcess(edit) };
    }

    const crop = activeCrop(info, edit);
    const { rotate, flip } = transformFor(edit);
    const input = openInput(file);
    const { output, finish, dispose } = await makeOutput(edit.format);
    try {
        const conversion = await Conversion.init({
            input,
            output,
            tracks: 'primary',
            trim: { start: edit.start, end: edit.end },
            video: {
                codec: videoCodec,
                rotate,
                flip,
                crop: crop ?? undefined,
                width: size.width,
                height: size.height,
                fit: 'fill',
                quality: QUALITY_HIGH,
                // Bake the turn into the frames, so every player shows it the same way
                allowTransformationMetadata: false,
                forceTranscode: true,
                process: videoProcess(edit, info.frameRate),
            },
            audio,
            copy: false,
            showWarnings: false,
        });
        if (!conversion.isValid) {
            const reasons = conversion.discardedTracks.map((entry) => entry.reason);
            if (reasons.includes('no_encodable_target_codec')) throw new NoEncoderError();
            throw new Error('This video uses a format the browser cannot decode. Try an MP4 or WebM file.');
        }
        await run(conversion, job);
        return await finish();
    } finally {
        await dispose();
        input.dispose();
    }
}

/** Fallback for browsers without WebCodecs: the same edit through ffmpeg.wasm, loaded only now. */
async function exportWithFfmpeg(file: File, info: SourceInfo, edit: Edit, copyStart: number | null, job: Job) {
    const [loader, { buildFfmpegArgs }] = await Promise.all([
        import('@/features/video-compressor/lib/ffmpeg'),
        import('./ffmpeg-args'),
    ]);
    const { getFFmpeg, runFFmpeg, deleteFiles, stageInput, terminateFFmpeg, untilAborted } = loader;
    const ffmpeg = await untilAborted(getFFmpeg(), job.signal);
    job.signal.throwIfAborted();
    const outName = `output.${edit.format}`;
    const abort = () => terminateFFmpeg();
    job.signal.addEventListener('abort', abort, { once: true });
    let input: Awaited<ReturnType<typeof stageInput>> | null = null;
    try {
        input = await stageInput(ffmpeg, file, Date.now());
        await runFFmpeg(ffmpeg, buildFfmpegArgs(info, edit, copyStart, input.path, outName), job.onProgress);
        const data = await ffmpeg.readFile(outName);
        if (typeof data === 'string' || data.byteLength < 100) throw new Error('The export produced an empty file.');
        return new Blob([new Uint8Array(data)], { type: MIME[edit.format] });
    } catch (err) {
        job.signal.throwIfAborted();
        throw err;
    } finally {
        job.signal.removeEventListener('abort', abort);
        await input?.cleanup();
        await deleteFiles(ffmpeg, [outName]);
    }
}

/** Exports the edit: a lossless copy when the edit allows it, otherwise a re-encode on WebCodecs or ffmpeg. */
export async function exportVideo(file: File, info: SourceInfo, edit: Edit, job: Job): Promise<ExportResult> {
    const started = performance.now();
    const plan = planLossless(info, edit);
    const size = outputDimensions(info, edit);
    const finish = (blob: Blob, lossless: boolean, engine: ExportResult['engine'], note: string | null) => ({
        blob,
        fileName: outputName(info.name, edit.format),
        duration: outputDuration(edit, lossless && plan.start !== null ? plan.start : edit.start),
        width: size.width,
        height: size.height,
        lossless,
        engine,
        timeTaken: performance.now() - started,
        note,
    });

    if (plan.start !== null) {
        const copied = await exportLossless(file, info, edit, plan.start, job);
        if (copied) return finish(copied, true, 'webcodecs', null);
    }
    const note =
        plan.start !== null ? `A lossless ${edit.format.toUpperCase()} was not possible for this video.` : null;
    try {
        return finish(await exportReencode(file, info, edit, job), false, 'webcodecs', note);
    } catch (err) {
        if (!(err instanceof NoEncoderError)) throw err;
        return finish(await exportWithFfmpeg(file, info, edit, null, job), false, 'ffmpeg', note);
    }
}

interface FrameOptions {
    edit: Edit;
    info: SourceInfo;
}

function sinkFor(track: InputVideoTrack, { edit, info }: FrameOptions, width?: number) {
    const crop = activeCrop(info, edit);
    const { rotate, flip } = transformFor(edit);
    const base = crop ?? editFrame(info, edit);
    const height = width ? Math.round((width * base.height) / base.width / 2) * 2 : undefined;
    return new CanvasSink(track, {
        rotation: rotate,
        flip,
        crop: crop ?? undefined,
        width,
        height,
        fit: 'fill',
        poolSize: 0,
    });
}

/** The frame shown at `time`, with rotation, flips and crop applied, as a PNG. */
export async function grabFrame(file: File, time: number, options: FrameOptions): Promise<Blob> {
    const input = openInput(file);
    try {
        const track = await input.getPrimaryVideoTrack();
        if (!track) throw new Error(UNREADABLE);
        const frame = await sinkFor(track, options).getCanvas(time);
        if (!frame) throw new Error('No frame at this time. Move the playhead a little and try again.');
        return await canvasToPng(frame.canvas);
    } finally {
        input.dispose();
    }
}

async function canvasToPng(canvas: HTMLCanvasElement | OffscreenCanvas): Promise<Blob> {
    if ('convertToBlob' in canvas) return canvas.convertToBlob({ type: 'image/png' });
    return new Promise((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not save the image.'))), 'image/png'),
    );
}

/** Evenly spaced times inside [start, end], each in the middle of its slot so the first and last frames are not black. */
export function sheetTimes(start: number, end: number, count: number): number[] {
    const slot = (end - start) / count;
    return Array.from({ length: count }, (_, i) => start + slot * (i + 0.5));
}

/**
 * A grid of `count` frames from the cut, each labelled with its time. `drawLabel` lets the page set the type, so the
 * sheet uses the site's fonts.
 */
export async function contactSheet(
    file: File,
    count: number,
    options: FrameOptions,
    drawLabel: (ctx: CanvasRenderingContext2D, time: number, x: number, y: number, width: number) => void,
    onProgress: (ratio: number) => void,
): Promise<Blob> {
    const { edit } = options;
    const input = openInput(file);
    try {
        const track = await input.getPrimaryVideoTrack();
        if (!track) throw new Error(UNREADABLE);
        const columns = Math.ceil(Math.sqrt(count));
        const rows = Math.ceil(count / columns);
        const cellWidth = 480;
        const sink = sinkFor(track, options, cellWidth);
        const times = sheetTimes(edit.start, edit.end, count);
        const gap = 12;
        const label = 28;
        let canvas: HTMLCanvasElement | null = null;
        let ctx: CanvasRenderingContext2D | null = null;
        let index = 0;
        for await (const frame of sink.canvasesAtTimestamps(times)) {
            if (frame) {
                if (!canvas || !ctx) {
                    const cellHeight = frame.canvas.height;
                    canvas = document.createElement('canvas');
                    canvas.width = columns * cellWidth + (columns + 1) * gap;
                    canvas.height = rows * (cellHeight + label) + (rows + 1) * gap;
                    ctx = canvas.getContext('2d');
                    if (!ctx) throw new Error('Could not draw the contact sheet.');
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                }
                const x = gap + (index % columns) * (cellWidth + gap);
                const y = gap + Math.floor(index / columns) * (frame.canvas.height + label + gap);
                ctx.drawImage(frame.canvas, x, y);
                drawLabel(ctx, times[index], x, y + frame.canvas.height, cellWidth);
            }
            index++;
            onProgress(index / count);
        }
        if (!canvas) throw new Error('No frames could be read from this cut.');
        return await canvasToPng(canvas);
    } finally {
        input.dispose();
    }
}

/** Small frames along the whole video for the timeline, as data URLs. */
export async function filmstrip(file: File, count: number, height: number, signal: AbortSignal): Promise<string[]> {
    const input = openInput(file);
    try {
        const track = await input.getPrimaryVideoTrack();
        if (!track) return [];
        const duration = await input.computeDuration();
        const width = Math.max(2, Math.round((height * track.displayWidth) / track.displayHeight));
        const sink = new CanvasSink(track, { width, height, fit: 'cover', poolSize: 0 });
        const urls: string[] = [];
        for await (const frame of sink.canvasesAtTimestamps(sheetTimes(0, duration, count))) {
            if (signal.aborted) break;
            if (!frame) continue;
            const canvas = frame.canvas;
            if (canvas instanceof HTMLCanvasElement) urls.push(canvas.toDataURL('image/jpeg', 0.7));
            else urls.push(URL.createObjectURL(await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.7 })));
        }
        return urls;
    } finally {
        input.dispose();
    }
}
