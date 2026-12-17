import { assertDownloaded } from '@/lib/downloads';
import { getFFmpeg } from '@/features/video-compressor/lib/ffmpeg';
import type { TrimRange } from '../types';
import { encodeWav, parseWav } from './wav';

const VIDEO_EXT = /\.(mp4|mov|mkv|webm|avi|m4v)$/i;

export function isVideoFile(file: File): boolean {
    return file.type.startsWith('video/') || VIDEO_EXT.test(file.name);
}

/** Probes media duration using an off-DOM audio/video element. */
export function probeMediaDuration(file: File): Promise<number | null> {
    return new Promise((resolve) => {
        const el = document.createElement(isVideoFile(file) ? 'video' : 'audio');
        el.preload = 'metadata';
        const url = URL.createObjectURL(file);
        const timer = window.setTimeout(() => {
            URL.revokeObjectURL(url);
            resolve(null);
        }, 5000);

        el.onloadedmetadata = () => {
            window.clearTimeout(timer);
            const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : null;
            URL.revokeObjectURL(url);
            resolve(dur);
        };
        el.onerror = () => {
            window.clearTimeout(timer);
            URL.revokeObjectURL(url);
            resolve(null);
        };
        el.src = url;
    });
}

function getAudioContextCtor(): typeof AudioContext {
    const win = window as Window & { webkitAudioContext?: typeof AudioContext };
    return window.AudioContext ?? win.webkitAudioContext!;
}

/** Decodes and resamples an audio file directly in the browser via Web Audio API. */
export async function decodeAudioViaWebAudio(
    file: File,
    targetSr: number,
    targetCh: number,
    trim: TrimRange | null,
): Promise<{ channels: Float32Array[]; durationSec: number }> {
    const AudioCtx = getAudioContextCtor();
    const actx = new AudioCtx();
    try {
        const ab = await file.arrayBuffer();
        const audioBuffer = await actx.decodeAudioData(ab);

        const startSec = trim?.startSec ? Math.max(0, trim.startSec) : 0;
        let endSec = trim?.endSec !== null && trim?.endSec !== undefined ? trim.endSec : audioBuffer.duration;
        endSec = Math.min(audioBuffer.duration, Math.max(startSec, endSec));
        const durationSec = Math.max(0, endSec - startSec);

        const targetFrames = Math.max(1, Math.ceil(durationSec * targetSr));
        const offline = new OfflineAudioContext(targetCh, targetFrames, targetSr);
        const src = offline.createBufferSource();
        src.buffer = audioBuffer;
        src.connect(offline.destination);
        src.start(0, startSec, durationSec);

        const rendered = await offline.startRendering();
        const channels: Float32Array[] = [];
        for (let ch = 0; ch < targetCh; ch++) {
            channels.push(new Float32Array(rendered.getChannelData(Math.min(ch, rendered.numberOfChannels - 1))));
        }
        return { channels, durationSec };
    } finally {
        await actx.close();
    }
}

/** Extracts and resamples audio from any video or audio file using FFmpeg WASM. */
export async function extractAudioViaFFmpeg(
    file: File,
    targetSr: number,
    targetCh: number,
    trim: TrimRange | null,
): Promise<{ channels: Float32Array[]; sampleRate: number }> {
    const ffmpeg = await getFFmpeg();
    const stamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const inName = `in_${stamp}_${safeName}`;
    const outName = `extracted_${stamp}.wav`;

    await ffmpeg.writeFile(inName, new Uint8Array(await file.arrayBuffer()));

    try {
        const args: string[] = [];
        if (trim && trim.startSec > 0) {
            args.push('-ss', String(trim.startSec));
        }
        args.push('-i', inName);
        if (trim && trim.endSec !== null) {
            const dur = Math.max(0, trim.endSec - trim.startSec);
            args.push('-t', String(dur));
        }
        args.push('-vn', '-ar', String(targetSr), '-ac', String(targetCh), outName);

        const code = await ffmpeg.exec(args);
        if (code !== 0) throw new Error('FFmpeg failed to extract audio from this file.');

        const wavData = await ffmpeg.readFile(outName);
        if (typeof wavData === 'string') throw new Error('Unexpected FFmpeg output.');
        return parseWav(wavData);
    } finally {
        await ffmpeg.deleteFile(inName).catch(() => undefined);
        await ffmpeg.deleteFile(outName).catch(() => undefined);
    }
}

/**
 * The whole sound of a file at `sampleRate` and `channels`: the browser's own decoder first, then FFmpeg for
 * videos and for formats the browser cannot read. FFmpeg must be downloaded for those.
 */
export async function decodeMedia(
    file: File,
    sampleRate: number,
    channels: number,
    trim: TrimRange | null,
): Promise<{ channels: Float32Array[] }> {
    if (!isVideoFile(file)) {
        try {
            return await decodeAudioViaWebAudio(file, sampleRate, channels, trim);
        } catch {
            // A format the browser cannot read goes to FFmpeg below
        }
    }
    await assertDownloaded('ffmpeg');
    return extractAudioViaFFmpeg(file, sampleRate, channels, trim);
}

/** Remuxes the original video stream with the cleaned speech audio track into an MP4 blob. */
export async function remuxVideoWithAudio(
    videoFile: File,
    channels: Float32Array[],
    sampleRate: number,
    trim: TrimRange | null,
): Promise<Blob> {
    const ffmpeg = await getFFmpeg();
    const stamp = Date.now();
    const ext =
        videoFile.name
            .split('.')
            .pop()
            ?.replace(/[^a-zA-Z0-9]/g, '') || 'mp4';
    const inVid = `in_vid_${stamp}.${ext}`;
    const inWav = `clean_mix_${stamp}.wav`;
    const outVid = `out_vid_${stamp}.mp4`;

    const wavBytes = encodeWav(channels, sampleRate);
    await ffmpeg.writeFile(inVid, new Uint8Array(await videoFile.arrayBuffer()));
    await ffmpeg.writeFile(inWav, wavBytes);

    try {
        const args: string[] = [];
        if (trim && trim.startSec > 0) {
            args.push('-ss', String(trim.startSec));
        }
        args.push('-i', inVid);
        if (trim && trim.endSec !== null) {
            const dur = Math.max(0, trim.endSec - trim.startSec);
            args.push('-t', String(dur));
        }
        args.push(
            '-i',
            inWav,
            '-c:v',
            'copy',
            '-c:a',
            'aac',
            '-b:a',
            '192k',
            '-map',
            '0:v:0',
            '-map',
            '1:a:0',
            '-shortest',
            outVid,
        );

        const code = await ffmpeg.exec(args);
        if (code !== 0) throw new Error('FFmpeg failed to combine cleaned audio with video.');

        const data = await ffmpeg.readFile(outVid);
        if (typeof data === 'string') throw new Error('Unexpected FFmpeg output.');
        const copy = new Uint8Array(data.byteLength);
        copy.set(data);
        return new Blob([copy], { type: 'video/mp4' });
    } finally {
        await ffmpeg.deleteFile(inVid).catch(() => undefined);
        await ffmpeg.deleteFile(inWav).catch(() => undefined);
        await ffmpeg.deleteFile(outVid).catch(() => undefined);
    }
}
