import {
    ALL_FORMATS,
    BufferTarget,
    Conversion,
    ConversionCanceledError,
    Input,
    Mp4OutputFormat,
    Output,
    StreamTarget,
    getFirstEncodableAudioCodec,
    getFirstEncodableVideoCodec,
    type ConversionAudioOptions,
} from 'mediabunny';
import type { BatchJob } from '@/hooks/use-batch';
import { DISK_RESULT_BYTES } from '../constants';
import type { CompressionResult, CompressionSettings } from '../types';
import type { VideoInput } from './inputs';
import { MIN_VIDEO_KBPS, planOutput } from './plan';
import { probeVideo } from './probe';
import { createOutputFile } from './save-picker';

const UNSUPPORTED = 'This browser cannot compress video. Use a recent Chrome, Edge, Safari or Firefox.';
const EMPTY = 'Compression produced an empty file.';

interface EncodeOptions {
    targetKbps: number;
    width: number;
    height: number;
    audioMode: CompressionSettings['audioMode'];
    audioBitrate: number;
}

interface EncodedFile {
    /** The result held in memory; null when it was written straight to disk. */
    blob: Blob | null;
    preview: Blob;
    size: number;
}

/** Where a finished run puts files that are too big to hold in memory. */
export interface DiskOutput {
    folder: FileSystemDirectoryHandle;
    /** Names already used in the folder during this run. */
    taken: Set<string>;
}

/** Name the compressed file gets. */
export function outputName(sourceName: string): string {
    return `compressed_${sourceName.replace(/\.[^/.]+$/, '')}.mp4`;
}

/** Whether any of these files may produce a result too big for memory at these settings, judged from sizes alone. */
export function mayNeedDisk(sizes: number[], settings: CompressionSettings): boolean {
    return sizes.some((size) => (settings.targetBytes ?? size * settings.ratio) > DISK_RESULT_BYTES);
}

/**
 * One WebCodecs transcode pass (hardware accelerated where the device has it). With a file handle the output is
 * streamed to disk, so its size is not bound by memory; without one it is built in memory.
 */
async function encode(
    video: VideoInput,
    { targetKbps, width, height, audioMode, audioBitrate }: EncodeOptions,
    handle: FileSystemFileHandle | null,
    { signal, report }: BatchJob,
): Promise<EncodedFile> {
    const input = new Input({ source: video.open(), formats: ALL_FORMATS });
    const writable = handle ? await handle.createWritable() : null;
    try {
        const track = await input.getPrimaryVideoTrack();
        if (!track) throw new Error('This file has no video track.');
        signal.throwIfAborted();

        const codec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width, height });
        if (!codec) throw new Error(UNSUPPORTED);

        let audio: ConversionAudioOptions = {};
        if (audioMode === 'remove') {
            audio = { discard: true };
        } else if (audioMode === 'compress') {
            const audioCodec = await getFirstEncodableAudioCodec(['aac', 'opus']);
            audio = { codec: audioCodec ?? undefined, bitrate: audioBitrate * 1000, forceTranscode: true };
        }

        const buffer = new BufferTarget();
        const output = writable
            ? new Output({ format: new Mp4OutputFormat(), target: new StreamTarget(writable, { chunked: true }) })
            : new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: buffer });
        const conversion = await Conversion.init({
            input,
            output,
            video: { codec, width, height, fit: 'fill', bitrate: targetKbps * 1000, forceTranscode: true },
            audio,
        });
        if (!conversion.isValid) throw new Error('This video format is not supported. Try an MP4, MOV or WebM file.');
        signal.throwIfAborted();
        conversion.onProgress = (ratio) => report(Math.max(0, Math.min(1, ratio)) * 100);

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

        if (handle) {
            const saved = await handle.getFile();
            if (saved.size < 1000) throw new Error(EMPTY);
            // A File from disk: the preview streams it without loading it into memory
            return { blob: null, preview: saved, size: saved.size };
        }
        const bytes = buffer.buffer;
        if (!bytes || bytes.byteLength < 1000) throw new Error(EMPTY);
        const blob = new Blob([bytes], { type: 'video/mp4' });
        return { blob, preview: blob, size: blob.size };
    } catch (err) {
        // Nothing reaches the chosen file until the stream closes, so aborting leaves it as it was
        await writable?.abort().catch(() => undefined);
        throw err;
    } finally {
        input.dispose();
    }
}

function describePlan(plan: ReturnType<typeof planOutput>): string | null {
    if (plan.clamped) return 'Smaller than this tool can make, so this is the smallest it could do.';
    if (plan.quality === 'low') return 'Very small for this resolution. Expect blocky video.';
    return null;
}

/**
 * Compresses one video. Throws on failure (the message is user-facing) or when `signal` aborts. A result that would
 * be too big for memory goes to the chosen folder when there is one.
 */
export async function compressVideo(
    video: VideoInput,
    settings: CompressionSettings,
    job: BatchJob,
    disk: DiskOutput | null,
): Promise<CompressionResult> {
    if (typeof VideoEncoder === 'undefined') throw new Error(UNSUPPORTED);
    if (settings.targetBytes !== null && settings.targetBytes >= video.size) {
        throw new Error('This video is already smaller than the size you asked for.');
    }

    const startTime = Date.now();
    const plan = planOutput(await probeVideo(video), settings);
    job.signal.throwIfAborted();
    const options = {
        width: plan.width,
        height: plan.height,
        audioMode: settings.audioMode,
        audioBitrate: settings.audioBitrate,
    };

    const fileName = outputName(video.name);
    const handle =
        disk && plan.bytes > DISK_RESULT_BYTES ? await createOutputFile(disk.folder, fileName, disk.taken) : null;

    try {
        let encoded = await encode(video, { ...options, targetKbps: plan.kbps }, handle, job);

        // Already efficient source: one more pass at a much lower bitrate
        if (encoded.size >= video.size) {
            job.report(0);
            const lower = Math.max(MIN_VIDEO_KBPS, Math.round(plan.kbps * 0.4));
            encoded = await encode(video, { ...options, targetKbps: lower }, handle, job);
        }

        return {
            blob: encoded.blob,
            preview: encoded.preview,
            size: encoded.size,
            savedAs: handle?.name ?? null,
            fileName,
            timeTaken: Date.now() - startTime,
            note: describePlan(plan),
        };
    } catch (err) {
        // Do not leave an empty file in the folder behind a failed or cancelled run
        if (handle && disk) await disk.folder.removeEntry(handle.name).catch(() => undefined);
        throw err;
    }
}
