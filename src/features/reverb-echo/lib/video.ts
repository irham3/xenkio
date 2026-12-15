import { deleteFiles, runFFmpeg, stageInput } from '@/features/video-compressor/lib/ffmpeg';
import { withEngine, writeRaw, type EngineJob } from '@/features/audio-editor/lib/engine';
import type { Pcm } from '@/features/audio-editor/lib/pcm';

export interface VideoOutput {
    ext: string;
    mime: string;
    /** Encoder arguments for the new sound track. */
    audio: string[];
}

const AAC = ['-c:a', 'aac', '-b:a', '256k'];
const MP4: VideoOutput = { ext: 'mp4', mime: 'video/mp4', audio: [...AAC, '-movflags', '+faststart'] };

/**
 * Keeps the container of the video, so its picture can be copied unchanged. WebM only takes Opus or Vorbis, and
 * ffmpeg's own Opus encoder only takes 48 kHz; every other container gets AAC. A picture that is re-encoded to
 * hold the last frame always becomes an MP4.
 */
export function videoOutput(fileName: string, holdLastFrame = false): VideoOutput {
    if (holdLastFrame) return MP4;
    const ext = fileName.match(/\.([a-z0-9]{1,5})$/i)?.[1]?.toLowerCase();
    switch (ext) {
        case 'webm':
            return {
                ext,
                mime: 'video/webm',
                audio: ['-c:a', 'opus', '-strict', '-2', '-b:a', '192k', '-ar', '48000'],
            };
        case 'mkv':
            return { ext, mime: 'video/x-matroska', audio: AAC };
        case 'mov':
            return { ext, mime: 'video/quicktime', audio: [...AAC, '-movflags', '+faststart'] };
        default:
            return MP4;
    }
}

/**
 * Arguments that take the first picture track of `videoPath` and replace its sound with the raw samples read by
 * `rawInput`. With `holdSeconds` the last frame stays on screen that long while the echo fades, which needs the
 * picture re-encoded; otherwise it is copied untouched. Subtitles and other tracks are left out.
 */
export function muxArgs(
    videoPath: string,
    rawInput: string[],
    output: VideoOutput,
    outputPath: string,
    holdSeconds = 0,
): string[] {
    const picture =
        holdSeconds > 0
            ? [
                  '-vf',
                  `scale=trunc(iw/2)*2:trunc(ih/2)*2,tpad=stop_mode=clone:stop_duration=${holdSeconds.toFixed(2)}`,
                  '-c:v',
                  'libx264',
                  '-preset',
                  'veryfast',
                  '-crf',
                  '18',
                  '-pix_fmt',
                  'yuv420p',
              ]
            : ['-c:v', 'copy'];
    return [
        '-i',
        videoPath,
        ...rawInput,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        ...picture,
        ...output.audio,
        '-y',
        outputPath,
    ];
}

/** Puts `pcm` into `video` as its only sound track, holding the last frame for `holdSeconds` when asked. */
export function replaceVideoSound(video: File, pcm: Pcm, holdSeconds: number, job: EngineJob): Promise<Blob> {
    const output = videoOutput(video.name, holdSeconds > 0);
    return withEngine(job, async (ffmpeg, stamp) => {
        const raw = `mux_in_${stamp}.raw`;
        const result = `mux_out_${stamp}.${output.ext}`;
        const staged = await stageInput(ffmpeg, video, stamp);
        try {
            const rawInput = await writeRaw(ffmpeg, raw, pcm);
            await runFFmpeg(ffmpeg, muxArgs(staged.path, rawInput, output, result, holdSeconds), (ratio) =>
                job.onProgress(Math.max(0, Math.min(1, ratio))),
            );
            const data = await ffmpeg.readFile(result);
            if (!(data instanceof Uint8Array) || data.byteLength === 0) throw new Error('The video came out empty.');
            return new Blob([new Uint8Array(data)], { type: output.mime });
        } catch (err) {
            if (job.signal.aborted) throw err;
            console.error('Video export failed', err);
            throw new Error(
                'The video could not be saved with the new sound. Save the sound alone as MP3 or WAV instead.',
            );
        } finally {
            await staged.cleanup();
            await deleteFiles(ffmpeg, [raw, result]);
        }
    });
}
