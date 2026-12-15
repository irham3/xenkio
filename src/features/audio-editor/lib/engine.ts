import {
    deleteFiles,
    getFFmpeg,
    isFFmpegLoaded,
    runFFmpeg,
    stageInput,
    terminateFFmpeg,
    untilAborted,
    type FFmpeg,
} from '@/features/video-compressor/lib/ffmpeg';
import { MissingDownloadError } from '@/lib/downloads';
import {
    encodeArgs,
    loudnormApplyFilter,
    loudnormMeasureFilter,
    parseLoudnorm,
    rawInputArgs,
    rawOutputArgs,
    speedFilter,
    type LoudnessTarget,
} from './ffmpeg-args';
import { formatInfo, type ExportFormat } from './formats';
import { encodeOpusInBrowser } from './opus';
import { deinterleave, interleave, type Pcm } from './pcm';
import { parseFloatWav } from './wav';

/** How a slow job reports back and is stopped. */
export interface EngineJob {
    signal: AbortSignal;
    /** 0..1 */
    onProgress: (ratio: number) => void;
    /** Called with true while the engine is starting for the first time. */
    onEngineLoading?: (loading: boolean) => void;
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/**
 * Runs `work` with the shared ffmpeg engine. Aborting the job ends the engine, because ffmpeg cannot be stopped
 * from outside; the next job starts a fresh one.
 */
export async function withEngine<T>(job: EngineJob, work: (ffmpeg: FFmpeg, stamp: number) => Promise<T>): Promise<T> {
    const firstLoad = !isFFmpegLoaded();
    if (firstLoad) job.onEngineLoading?.(true);
    let ffmpeg: FFmpeg;
    try {
        ffmpeg = await untilAborted(getFFmpeg(), job.signal);
    } catch (err) {
        if (job.signal.aborted || err instanceof MissingDownloadError) throw err;
        throw new Error('The audio engine did not start. Reload the page and try again.');
    } finally {
        if (firstLoad) job.onEngineLoading?.(false);
    }
    job.signal.addEventListener('abort', terminateFFmpeg, { once: true });
    try {
        return await untilAborted(work(ffmpeg, Date.now()), job.signal);
    } catch (err) {
        // A failed run can leave the engine's memory broken, so the next job gets a fresh one
        if (!job.signal.aborted) terminateFFmpeg();
        throw err;
    } finally {
        job.signal.removeEventListener('abort', terminateFFmpeg);
    }
}

/** Writes `pcm` as raw float samples for ffmpeg to read. */
export async function writeRaw(ffmpeg: FFmpeg, path: string, pcm: Pcm): Promise<string[]> {
    await ffmpeg.writeFile(path, new Uint8Array(interleave(pcm).buffer));
    return rawInputArgs(path, pcm.sampleRate, pcm.channels.length);
}

async function readRaw(ffmpeg: FFmpeg, path: string, channels: number, sampleRate: number): Promise<Pcm> {
    const data = await ffmpeg.readFile(path);
    if (!(data instanceof Uint8Array) || data.byteLength < 4) throw new Error('The engine returned no audio.');
    const aligned = data.byteOffset % 4 === 0 ? data : data.slice();
    const samples = new Float32Array(aligned.buffer, aligned.byteOffset, Math.floor(aligned.byteLength / 4));
    return deinterleave(samples, channels, sampleRate);
}

/** Plays faster or slower without changing the pitch. */
export function changeSpeed(pcm: Pcm, rate: number, job: EngineJob): Promise<Pcm> {
    const filter = speedFilter(rate);
    return withEngine(job, async (ffmpeg, stamp) => {
        const input = `speed_in_${stamp}.raw`;
        const output = `speed_out_${stamp}.raw`;
        try {
            const inputArgs = await writeRaw(ffmpeg, input, pcm);
            // Progress is measured against the input length; the output is 1/rate as long
            await runFFmpeg(ffmpeg, [...inputArgs, '-af', filter, ...rawOutputArgs(output, pcm.sampleRate)], (r) =>
                job.onProgress(clamp01(r * rate)),
            );
            return await readRaw(ffmpeg, output, pcm.channels.length, pcm.sampleRate);
        } finally {
            await deleteFiles(ffmpeg, [input, output]);
        }
    });
}

/** Two-pass EBU R128 loudness normalisation to `target` LUFS. */
export function normalizeLoudness(pcm: Pcm, target: LoudnessTarget, job: EngineJob): Promise<Pcm> {
    return withEngine(job, async (ffmpeg, stamp) => {
        const input = `loud_in_${stamp}.raw`;
        const output = `loud_out_${stamp}.raw`;
        const log: string[] = [];
        const listen = ({ message }: { message: string }) => log.push(message);
        try {
            const inputArgs = await writeRaw(ffmpeg, input, pcm);
            ffmpeg.on('log', listen);
            try {
                await runFFmpeg(ffmpeg, [...inputArgs, '-af', loudnormMeasureFilter(target), '-f', 'null', '-'], (r) =>
                    job.onProgress(clamp01(r) * 0.5),
                );
            } finally {
                ffmpeg.off('log', listen);
            }
            const measured = parseLoudnorm(log.join('\n'));
            if (!measured) throw new Error('This audio is silent or too short to measure, so it cannot be normalised.');
            await runFFmpeg(
                ffmpeg,
                [...inputArgs, '-af', loudnormApplyFilter(target, measured), ...rawOutputArgs(output, pcm.sampleRate)],
                (r) => job.onProgress(0.5 + clamp01(r) * 0.5),
            );
            return await readRaw(ffmpeg, output, pcm.channels.length, pcm.sampleRate);
        } finally {
            await deleteFiles(ffmpeg, [input, output]);
        }
    });
}

/**
 * Encodes `pcm` to a compressed or FLAC file. Ogg Opus uses the browser's own encoder where there is one, because
 * the libopus in the ffmpeg build crashes; ffmpeg's native Opus encoder is the fallback.
 */
export async function encodeAudio(
    pcm: Pcm,
    format: Exclude<ExportFormat, 'wav'>,
    bitrate: number,
    job: EngineJob,
): Promise<Blob> {
    const info = formatInfo(format);
    if (format === 'ogg') {
        const blob = await encodeOpusInBrowser(pcm, bitrate, job.signal, job.onProgress).catch((err: unknown) => {
            if (job.signal.aborted) throw err;
            console.error('Browser Opus encoder failed', err);
            return null;
        });
        if (blob) return blob;
    }
    return withEngine(job, async (ffmpeg, stamp) => {
        const input = `enc_in_${stamp}.raw`;
        const output = `enc_out_${stamp}.${info.ext}`;
        try {
            const inputArgs = await writeRaw(ffmpeg, input, pcm);
            await runFFmpeg(ffmpeg, [...inputArgs, ...encodeArgs(format, bitrate, pcm.sampleRate), '-y', output], (r) =>
                job.onProgress(clamp01(r)),
            );
            const data = await ffmpeg.readFile(output);
            if (!(data instanceof Uint8Array) || data.byteLength === 0) throw new Error('The export came out empty.');
            return new Blob([new Uint8Array(data)], { type: info.mime });
        } catch (err) {
            if (job.signal.aborted) throw err;
            console.error('Audio export failed', err);
            throw new Error(`${info.label} export failed. Try WAV, which needs no encoder.`);
        } finally {
            await deleteFiles(ffmpeg, [input, output]);
        }
    });
}

/**
 * Takes the first sound track out of any file ffmpeg can read, resampled to `sampleRate` when one is given. Used
 * when the browser's own decoder does not know the format, and for very large files. More than two channels are
 * mixed down to stereo.
 */
export function extractWithEngine(file: File, sampleRate: number | null, job: EngineJob): Promise<Pcm> {
    return withEngine(job, async (ffmpeg, stamp) => {
        const output = `extract_${stamp}.wav`;
        const staged = await stageInput(ffmpeg, file, stamp);
        const extract = async (stereo: boolean) => {
            await runFFmpeg(
                ffmpeg,
                [
                    '-i',
                    staged.path,
                    '-vn',
                    '-map',
                    '0:a:0',
                    ...(stereo ? ['-ac', '2'] : []),
                    ...(sampleRate ? ['-ar', String(sampleRate)] : []),
                    '-c:a',
                    'pcm_f32le',
                    '-f',
                    'wav',
                    '-y',
                    output,
                ],
                (r) => job.onProgress(clamp01(r)),
            );
            const data = await ffmpeg.readFile(output);
            const wav = data instanceof Uint8Array ? parseFloatWav(data) : null;
            if (!wav) throw new Error('The engine returned no audio.');
            return wav;
        };
        try {
            let wav = await extract(false);
            if (wav.channels > 2) wav = await extract(true);
            return deinterleave(wav.samples, wav.channels, wav.sampleRate);
        } finally {
            await staged.cleanup();
            await deleteFiles(ffmpeg, [output]);
        }
    });
}
