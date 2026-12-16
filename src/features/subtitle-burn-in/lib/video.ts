import { deleteFiles, runFFmpeg, stageInput, type FFmpeg } from '@/features/video-compressor/lib/ffmpeg';
import { withEngine, type EngineJob } from '@/features/audio-editor/lib/engine';
import { toSrt } from '@/features/speech-to-text/lib/subtitles';
import type { Cue } from './cues';
import { toAss, type CaptionStyle } from './style';

export const FONT_URL = '/fonts/captions/captions.ttf';
const FONTS_DIR = '/captions';

/** Languages whose script the caption font draws. Others can still get a subtitle track or file. */
const LATIN_SCRIPT = new Set(['id', 'en', 'es', 'fr', 'de', 'it', 'pt', 'ms', 'tr', 'nl', 'pl']);
export const canBurnIn = (language: string) => LATIN_SCRIPT.has(language.split('-')[0]);

/** ISO 639-2 codes, which video files use to name a subtitle track's language. */
const TRACK_LANGUAGE: Record<string, string> = {
    id: 'ind',
    en: 'eng',
    ja: 'jpn',
    ko: 'kor',
    zh: 'zho',
    es: 'spa',
    fr: 'fra',
    de: 'deu',
    it: 'ita',
    pt: 'por',
    ru: 'rus',
    hi: 'hin',
    ar: 'ara',
    ms: 'msa',
    th: 'tha',
    vi: 'vie',
    tr: 'tur',
    nl: 'nld',
    pl: 'pol',
};
const trackLanguage = (language: string) => TRACK_LANGUAGE[language.split('-')[0]] ?? 'und';

export interface VideoOutput {
    ext: string;
    mime: string;
}

const MP4: VideoOutput = { ext: 'mp4', mime: 'video/mp4' };
const MKV: VideoOutput = { ext: 'mkv', mime: 'video/x-matroska' };

/**
 * A subtitle track keeps the picture and sound as they are, so it needs a container that takes them: MP4 for
 * MP4 and MOV, Matroska for the rest (WebM's VP9 and Opus, and anything unusual). Burned-in video is always MP4.
 */
export function trackOutput(fileName: string): VideoOutput {
    const ext = fileName.match(/\.([a-z0-9]{1,5})$/i)?.[1]?.toLowerCase();
    return ext === 'mp4' || ext === 'mov' || ext === 'm4v' ? MP4 : MKV;
}

/** Draws the captions into the picture, which is re-encoded; the sound becomes AAC so any MP4 player plays it. */
export function burnArgs(input: string, assPath: string, output: string): string[] {
    return [
        '-i',
        input,
        '-map',
        '0:v:0',
        '-map',
        '0:a:0?',
        '-vf',
        `subtitles=filename=${assPath}:fontsdir=${FONTS_DIR},scale=trunc(iw/2)*2:trunc(ih/2)*2`,
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-movflags',
        '+faststart',
        '-y',
        output,
    ];
}

/** Adds the captions as a subtitle track that players can turn on and off; picture and sound are copied. */
export function trackArgs(input: string, srtPath: string, output: string, container: VideoOutput, language: string) {
    const mp4 = container.ext === 'mp4';
    return [
        '-i',
        input,
        '-i',
        srtPath,
        '-map',
        '0:v:0',
        '-map',
        '0:a:0?',
        '-map',
        '1:0',
        '-c:v',
        'copy',
        '-c:a',
        'copy',
        '-c:s',
        mp4 ? 'mov_text' : 'srt',
        '-metadata:s:s:0',
        `language=${trackLanguage(language)}`,
        '-disposition:s:0',
        'default',
        ...(mp4 ? ['-movflags', '+faststart'] : []),
        '-y',
        output,
    ];
}

async function writeFont(ffmpeg: FFmpeg) {
    const response = await fetch(FONT_URL);
    if (!response.ok) throw new Error('The caption font did not load. Check the connection and try again.');
    await ffmpeg.createDir(FONTS_DIR).catch(() => undefined);
    await ffmpeg.writeFile(`${FONTS_DIR}/captions.ttf`, new Uint8Array(await response.arrayBuffer()));
}

export interface VideoJob {
    video: File;
    cues: Cue[];
    language: string;
    /** Burn the captions into the picture in this style; without it they go in as a subtitle track. */
    burn: { style: CaptionStyle; width: number; height: number } | null;
}

/** Makes the video with its captions, burned in or as a track. */
export function saveVideo(
    { video, cues, language, burn }: VideoJob,
    job: EngineJob,
): Promise<{ blob: Blob; ext: string }> {
    const output = burn ? MP4 : trackOutput(video.name);
    return withEngine(job, async (ffmpeg, stamp) => {
        const subs = `subs_${stamp}.${burn ? 'ass' : 'srt'}`;
        const result = `captions_out_${stamp}.${output.ext}`;
        const staged = await stageInput(ffmpeg, video, stamp);
        try {
            if (burn) {
                await writeFont(ffmpeg);
                await ffmpeg.writeFile(subs, toAss(cues, burn.style, burn.width, burn.height, language));
            } else {
                await ffmpeg.writeFile(subs, toSrt(cues));
            }
            const args = burn
                ? burnArgs(staged.path, subs, result)
                : trackArgs(staged.path, subs, result, output, language);
            await runFFmpeg(ffmpeg, args, (ratio) => job.onProgress(Math.max(0, Math.min(1, ratio))));
            const data = await ffmpeg.readFile(result);
            if (!(data instanceof Uint8Array) || data.byteLength === 0) throw new Error('The video came out empty.');
            return { blob: new Blob([new Uint8Array(data)], { type: output.mime }), ext: output.ext };
        } catch (err) {
            if (job.signal.aborted) throw err;
            console.error('Caption export failed', err);
            throw new Error(
                burn
                    ? 'The captions could not be burned into this video. Try saving it with a subtitle track, or save an SRT file.'
                    : 'The subtitle track could not be added to this video. Try burning the captions in, or save an SRT file.',
            );
        } finally {
            await staged.cleanup();
            await deleteFiles(ffmpeg, [subs, result]);
        }
    });
}
