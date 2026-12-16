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
import { assertDownloaded } from '@/lib/downloads';
import { readFileInfo } from './duration';
import { encodeWithGifski, MAX_FRAME_BYTES, parsePam } from './gifski';

export interface GifSettings {
    /** 'fast' is ffmpeg's one palette for the clip; 'quality' is gifski, with more colours per frame. */
    encoder: 'fast' | 'quality';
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
    encoder: 'fast',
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
 * GIF encode of one video: a two-pass palette in ffmpeg, or ffmpeg's frames handed to gifski. Throws on failure (the message is user-facing) or when `signal`
 * aborts, which also stops the engine.
 */
export async function convertToGif(
    file: File,
    settings: GifSettings,
    { signal, report }: BatchJob,
): Promise<GifResult> {
    const startedAt = Date.now();
    const quality = settings.encoder === 'quality';
    if (quality) await assertDownloaded('gifski');
    const source = await readFileInfo(file).catch(() => {
        throw new Error('This video cannot be read by your browser. Try an MP4 (H.264) or WebM file.');
    });
    signal.throwIfAborted();
    const sourceDuration = source.duration;
    const clip = clipWithin(settings, sourceDuration);
    if (quality) {
        const width = Math.min(settings.width, source.width);
        const height = (width / source.width) * source.height;
        if (width * height * 4 * settings.fps * clip.duration > MAX_FRAME_BYTES) {
            throw new Error('Too long or too large for best colours. Shorten it, lower the width, or use Fast.');
        }
    }

    const ffmpeg = await untilAborted(getFFmpeg(), signal);
    const stamp = Date.now();
    const paletteFile = `palette_${stamp}.png`;
    const outputFile = `output_${stamp}.gif`;
    const framesFile = `frames_${stamp}.pam`;
    let staged: StagedInput | null = null;

    // ffmpeg cannot be interrupted from outside, so stopping it means ending the engine; the next file starts a fresh one
    signal.addEventListener('abort', terminateFFmpeg, { once: true });
    try {
        staged = await untilAborted(stageInput(ffmpeg, file, stamp), signal);

        // Never upscale beyond the source width
        const filters = `fps=${settings.fps},scale=min(${settings.width}\\,iw):-1:flags=lanczos`;
        const timeArgs = ['-ss', clip.startTime.toFixed(2), '-t', clip.duration.toFixed(2)];

        const input = staged.path;
        const read = async (path: string) => {
            const data = await untilAborted(ffmpeg.readFile(path), signal);
            if (!(data instanceof Uint8Array) || data.length === 0) {
                throw new Error('Conversion produced an empty file.');
            }
            return new Uint8Array(data);
        };

        const fast = async () => {
            // Pass 1: build an optimal 256-color palette from the clip
            await untilAborted(
                runFFmpeg(
                    ffmpeg,
                    [...timeArgs, '-i', input, '-vf', `${filters},palettegen=stats_mode=diff`, '-y', paletteFile],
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
                        input,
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
            return read(outputFile);
        };

        const best = async () => {
            const scale = clip.duration > 0 ? sourceDuration / clip.duration : 1;
            const output = ['-vf', filters, '-pix_fmt', 'rgba', '-c:v', 'pam', '-f', 'image2pipe', '-y', framesFile];
            await untilAborted(
                runFFmpeg(ffmpeg, [...timeArgs, '-i', input, ...output], (ratio) =>
                    report(Math.max(0, Math.min(1, ratio * scale)) * 40),
                ),
                signal,
            );
            const frames = parsePam(await read(framesFile));
            await deleteFiles(ffmpeg, [framesFile]);
            // gifski reports no progress of its own
            report(50);
            return encodeWithGifski(frames, settings.fps, signal);
        };

        const data = quality ? await best() : await fast();
        const blob = new Blob([data], { type: 'image/gif' });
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
        await deleteFiles(ffmpeg, [paletteFile, outputFile, framesFile]);
    }
}
