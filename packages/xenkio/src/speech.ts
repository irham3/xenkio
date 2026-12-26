import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { WHISPER_MODELS, WHISPER_SAMPLE_RATE } from '@/features/speech-to-text/constants';
import { segmentBounds } from '@/features/speech-to-text/lib/segments';
import { loadTransformers, MODEL_OPTIONS, once } from './extras';

export interface TranscribeOptions {
    /** Two-letter code of the spoken language, such as "id". English when left out. */
    language?: string;
    /** "accurate" is slower and its model is about three times larger. */
    model?: 'fast' | 'accurate';
}

export interface Transcript {
    text: string;
    /** What was said when, in seconds. */
    chunks: { start: number; end: number; text: string }[];
}

const run = promisify(execFile);

/** Recordings only. ffmpeg also reads playlists, and those can point at other files. */
const CONTAINERS = 'aac,aiff,asf,avi,flac,matroska,webm,mov,mp4,mp3,ogg,wav';

/** The sound of an audio or video file as the model needs it. */
async function decode(data: Uint8Array): Promise<Float32Array> {
    const folder = await mkdtemp(join(tmpdir(), 'xenkio-'));
    try {
        const input = join(folder, 'input');
        const output = join(folder, 'output');
        await writeFile(input, data);
        const format = ['-vn', '-ac', '1', '-ar', String(WHISPER_SAMPLE_RATE), '-f', 'f32le'];
        await run('ffmpeg', ['-v', 'error', '-format_whitelist', CONTAINERS, '-i', input, ...format, output]);
        const { buffer, byteOffset, byteLength } = await readFile(output);
        return new Float32Array(buffer.slice(byteOffset, byteOffset + byteLength));
    } catch (error) {
        const isMissing = error instanceof Error && 'code' in error && error.code === 'ENOENT';
        const message = isMissing
            ? 'Reading audio needs ffmpeg. Install it from https://ffmpeg.org and try again.'
            : 'The recording could not be read. It is damaged, has no sound or is not audio or video.';
        throw new Error(message, { cause: error });
    } finally {
        await rm(folder, { recursive: true, force: true });
    }
}

const loadTranscriber = once(async (model: 'fast' | 'accurate') => {
    const { pipeline } = await loadTransformers();
    return pipeline('automatic-speech-recognition', WHISPER_MODELS[model].repo, MODEL_OPTIONS);
});

/** Writes down what is said in an audio or video file. Needs ffmpeg, and downloads a model on first use. */
export async function transcribeAudio(
    recording: Uint8Array,
    { language = 'en', model = 'fast' }: TranscribeOptions = {},
): Promise<Transcript> {
    const audio = await decode(recording);
    const transcribe = await loadTranscriber(model);
    const bounds = segmentBounds(audio, WHISPER_SAMPLE_RATE);
    const chunks: Transcript['chunks'] = [];
    for (let index = 0; index + 1 < bounds.length; index++) {
        const offset = bounds[index] / WHISPER_SAMPLE_RATE;
        const output = await transcribe(audio.subarray(bounds[index], bounds[index + 1]), {
            language,
            task: 'transcribe',
            chunk_length_s: 30,
            stride_length_s: 5,
            return_timestamps: true,
        });
        for (const part of [output].flat()) {
            for (const { text, timestamp } of part.chunks ?? []) {
                const [start, end] = timestamp;
                chunks.push({ start: offset + start, end: offset + (end ?? start), text: text.trim() });
            }
        }
    }
    return {
        text: chunks
            .map(({ text }) => text)
            .join(' ')
            .trim(),
        chunks,
    };
}
