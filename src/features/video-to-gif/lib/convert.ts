import type { BatchJob } from '@/hooks/use-batch';
import {
    deleteFiles,
    getFFmpeg,
    runFFmpeg,
    stageInput,
    terminateFFmpeg,
    untilAborted,
    type StagedInput,
} from '@/features/video-compressor/lib/ffmpeg';
import { readFileDuration } from './duration';

export interface GifSettings {
    fps: number;
    width: number;
    /** Where the clip starts, in seconds. Pulled back so the clip always fits inside the video. */
    startTime: number;
    /** Clip length in seconds. Shortened to the video's length when the video is shorter. */
    duration: number;
}

export interface GifResult {
    blob: Blob;
    size: number;
    fileName: string;
    timeTaken: number;
}

export const DEFAULT_GIF_SETTINGS: GifSettings = {
    fps: 15,
    width: 480,
    startTime: 0,
    duration: 5,
};

export const MIN_CLIP = 0.5;
export const MAX_CLIP = 30;

/** The clip inside a video of `length` seconds: as asked for, but never past the start or end. */
function clipWithin(settings: GifSettings, length: number) {
    const duration = Math.min(settings.duration, length);
    return { duration, startTime: Math.max(0, Math.min(settings.startTime, length - duration)) };
}

/**
 * Two-pass palette GIF encode of one video. Throws on failure (the message is user-facing) or when `signal`
 * aborts, which also stops the engine.
 */
export async function convertToGif(
    file: File,
    settings: GifSettings,
    { signal, report }: BatchJob,
): Promise<GifResult> {
    const startedAt = Date.now();
    const sourceDuration = await readFileDuration(file).catch(() => {
        throw new Error('This video cannot be read by your browser. Try an MP4 (H.264) or WebM file.');
    });
    signal.throwIfAborted();
    const clip = clipWithin(settings, sourceDuration);

    const ffmpeg = await untilAborted(getFFmpeg(), signal);
    const stamp = Date.now();
    const paletteFile = `palette_${stamp}.png`;
    const outputFile = `output_${stamp}.gif`;
    let staged: StagedInput | null = null;

    // ffmpeg cannot be interrupted from outside, so stopping it means ending the engine; the next file starts a fresh one
    signal.addEventListener('abort', terminateFFmpeg, { once: true });
    try {
        staged = await untilAborted(stageInput(ffmpeg, file, stamp), signal);

        // Never upscale beyond the source width
        const filters = `fps=${settings.fps},scale=min(${settings.width}\\,iw):-1:flags=lanczos`;
        const timeArgs = ['-ss', clip.startTime.toFixed(2), '-t', clip.duration.toFixed(2)];

        // Pass 1: build an optimal 256-color palette from the clip
        await untilAborted(
            runFFmpeg(
                ffmpeg,
                [...timeArgs, '-i', staged.path, '-vf', `${filters},palettegen=stats_mode=diff`, '-y', paletteFile],
                (ratio) => report(Math.max(0, Math.min(1, ratio)) * 10),
            ),
            signal,
        );

        // Pass 2: the palette is input 0, so ffmpeg's progress is relative to the video's full duration
        const scale = clip.duration > 0 ? sourceDuration / clip.duration : 1;
        await untilAborted(
            runFFmpeg(
                ffmpeg,
                [
                    '-i',
                    paletteFile,
                    ...timeArgs,
                    '-i',
                    staged.path,
                    '-lavfi',
                    `[1:v]${filters}[x];[x][0:v]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
                    '-loop',
                    '0',
                    '-y',
                    outputFile,
                ],
                (ratio) => report(10 + Math.max(0, Math.min(1, ratio * scale)) * 90),
            ),
            signal,
        );

        const data = await untilAborted(ffmpeg.readFile(outputFile), signal);
        if (!(data instanceof Uint8Array) || data.length === 0) throw new Error('Conversion produced an empty file.');
        const blob = new Blob([new Uint8Array(data)], { type: 'image/gif' });
        return {
            blob,
            size: blob.size,
            fileName: `${file.name.replace(/\.[^/.]+$/, '')}.gif`,
            timeTaken: Date.now() - startedAt,
        };
    } catch (err) {
        if (signal.aborted) throw err;
        console.error('GIF conversion failed', err);
        throw new Error('Conversion failed. Try a shorter clip or lower resolution.');
    } finally {
        signal.removeEventListener('abort', terminateFFmpeg);
        await staged?.cleanup();
        await deleteFiles(ffmpeg, [paletteFile, outputFile]);
    }
}
