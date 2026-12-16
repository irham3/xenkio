import { withEngine, writeRaw, type EngineJob } from '@/features/audio-editor/lib/engine';
import { deleteFiles, runFFmpeg, stageInput } from '@/features/video-compressor/lib/ffmpeg';
import type { Pcm } from '@/features/audio-editor/lib/pcm';
import { cutAudio, keptFrames, videoFilter, type Range } from './cuts';

/** Writes the video without the cut stretches, as H.264 and AAC in MP4. */
export function renderCuts(
    video: File,
    pcm: Pcm,
    cuts: Range[],
    info: { duration: number; frameRate: number },
    job: EngineJob,
): Promise<Blob> {
    const frameRate = Number(Math.min(60, info.frameRate).toFixed(3));
    const kept = keptFrames(cuts, info.duration, frameRate);
    if (kept.length === 0) return Promise.reject(new Error('Every part is cut. Keep at least one.'));
    const sound = { sampleRate: pcm.sampleRate, channels: cutAudio(pcm.channels, pcm.sampleRate, kept, frameRate) };
    const length = kept.reduce((sum, range) => sum + range.end - range.start, 0) / frameRate;

    return withEngine(job, async (ffmpeg, stamp) => {
        const audio = `jump_${stamp}.raw`;
        const filter = `jump_${stamp}.filter`;
        const output = `jump_${stamp}.mp4`;
        const staged = await stageInput(ffmpeg, video, stamp);
        // ffmpeg measures progress against the source, so it is read from the output time instead.
        const report = ({ time }: { time: number }) =>
            job.onProgress(Math.max(0, Math.min(1, time / 1_000_000 / length)));
        try {
            const audioInput = await writeRaw(ffmpeg, audio, sound);
            await ffmpeg.writeFile(filter, videoFilter(kept, frameRate));
            ffmpeg.on('progress', report);
            await runFFmpeg(
                ffmpeg,
                [
                    ...['-i', staged.path, ...audioInput],
                    ...['-map', '0:v:0', '-map', '1:a:0', '-filter_script:v', filter],
                    ...['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p'],
                    ...['-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-y', output],
                ],
                () => undefined,
            );
            const data = await ffmpeg.readFile(output);
            if (!(data instanceof Uint8Array) || data.byteLength === 0) throw new Error('The video came out empty.');
            return new Blob([new Uint8Array(data)], { type: 'video/mp4' });
        } finally {
            ffmpeg.off('progress', report);
            await staged.cleanup();
            await deleteFiles(ffmpeg, [audio, filter, output]);
        }
    });
}
