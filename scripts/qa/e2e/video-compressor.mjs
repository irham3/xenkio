// Video Compressor offline: the output is smaller, plays for as long as the source, and its speech
// survives. The input is a busy 720p clip with the English speech fixture looped under it.
// Needs ffmpeg and ffprobe on PATH (they build the clip and measure the result; the tool itself uses WebCodecs).
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const RATE = 6000; // speech lives under 3 kHz, so 6 kHz keeps it and keeps the correlation cheap
const MAX_LAG = 400; // 67 ms: AAC encoder delay is about 21-44 ms

const ffmpeg = (...args) => run('ffmpeg', ['-v', 'error', '-y', ...args], { maxBuffer: 1 << 28, encoding: 'buffer' });
const probe = async (file, entries) =>
    JSON.parse((await run('ffprobe', ['-v', 'error', '-show_entries', entries, '-of', 'json', file])).stdout);
const pcm = async (file) =>
    new Int16Array(
        (await ffmpeg('-i', file, '-vn', '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-')).stdout.buffer.slice(0),
    );
const meanVolume = async (file) => {
    const { stderr } = await run('ffmpeg', ['-nostats', '-i', file, '-vn', '-af', 'volumedetect', '-f', 'null', '-']);
    return Number(/mean_volume: (-?[\d.]+) dB/.exec(stderr)[1]);
};

/** Best normalized cross-correlation of two signals over a small range of delays. */
function correlation(a, b) {
    let best = 0;
    for (let lag = -MAX_LAG; lag <= MAX_LAG; lag++) {
        let ab = 0,
            aa = 0,
            bb = 0;
        const from = Math.max(0, -lag);
        const to = Math.min(a.length, b.length - lag);
        for (let i = from; i < to; i++) {
            ab += a[i] * b[i + lag];
            aa += a[i] * a[i];
            bb += b[i + lag] * b[i + lag];
        }
        best = Math.max(best, ab / Math.sqrt(aa * bb));
    }
    return best;
}

const videoCompressorFlow = async ({ page, context, origin, check, fixture }) => {
    const dir = await mkdtemp(join(tmpdir(), 'xenkio-video-'));
    try {
        const source = join(dir, 'speech-clip.mp4');
        await ffmpeg(
            '-f',
            'lavfi',
            '-i',
            'mandelbrot=s=1280x720:r=30',
            '-stream_loop',
            '2',
            '-i',
            fixture('speech-en.wav'),
            '-t',
            '14',
            '-c:v',
            'libx264',
            '-b:v',
            '5M',
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            source,
        );
        const input = await readFile(source);

        await page.goto(`${origin}/tools/video-compressor`);
        await page.waitForTimeout(3000);
        await context.setOffline(true);
        await page.reload();

        await page
            .locator('input[type=file]')
            .first()
            .setInputFiles({ name: 'speech-clip.mp4', mimeType: 'video/mp4', buffer: input });
        await page.getByRole('button', { name: 'Compress 1 video' }).click();
        const download = page.getByRole('button', { name: /^Download/ });
        await download.waitFor({ timeout: 120000 });
        const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
        const output = join(dir, 'compressed.mp4');
        await file.saveAs(output);

        const outSize = (await stat(output)).size;
        check('compressed video is smaller', outSize < input.length, `${input.length} -> ${outSize}`);

        const { streams } = await probe(output, 'stream=codec_type,codec_name,duration');
        const audio = streams.find((s) => s.codec_type === 'audio');
        const video = streams.find((s) => s.codec_type === 'video');
        check('output keeps an audio track', Boolean(audio), audio?.codec_name);
        if (!audio || !video) return;
        check(
            'audio and video last the same',
            Math.abs(audio.duration - video.duration) < 0.1,
            `${audio.duration}s vs ${video.duration}s`,
        );

        const [before, after] = [await meanVolume(source), await meanVolume(output)];
        check('speech level is unchanged', Math.abs(before - after) < 1.5, `${before} dB -> ${after} dB`);

        const similarity = correlation(await pcm(source), await pcm(output));
        check('speech waveform matches the source', similarity > 0.9, `correlation ${similarity.toFixed(3)}`);
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
};

export default videoCompressorFlow;
