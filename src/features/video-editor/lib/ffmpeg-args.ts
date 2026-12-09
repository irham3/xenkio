import type { Edit, SourceInfo } from '../types';
import { activeCrop, outputDimensions, transformFor } from './plan';

/** atempo takes 0.5 to 2 per step, so other speeds are a chain of steps. */
export function atempoChain(speed: number): string[] {
    const steps: string[] = [];
    let rest = speed;
    while (rest > 2) {
        steps.push('atempo=2');
        rest /= 2;
    }
    while (rest < 0.5) {
        steps.push('atempo=0.5');
        rest /= 0.5;
    }
    if (Math.abs(rest - 1) > 1e-6) steps.push(`atempo=${Number(rest.toFixed(6))}`);
    return steps;
}

const ROTATE_FILTERS: Record<number, string[]> = {
    0: [],
    90: ['transpose=1'],
    180: ['transpose=1', 'transpose=1'],
    270: ['transpose=2'],
};

const seconds = (value: number) => value.toFixed(3);

/**
 * Arguments for ffmpeg.wasm, the fallback for browsers without WebCodecs. With `copyStart` the streams are copied
 * from that keyframe; otherwise the video is re-encoded with every edit applied.
 */
export function buildFfmpegArgs(
    info: SourceInfo,
    edit: Edit,
    copyStart: number | null,
    inName: string,
    outName: string,
): string[] {
    if (copyStart !== null) {
        return [
            ...['-ss', seconds(copyStart), '-to', seconds(edit.end), '-i', inName],
            ...['-map', '0:v:0', ...(edit.muted ? ['-an'] : ['-map', '0:a:0?']), '-c', 'copy'],
            ...['-avoid_negative_ts', 'make_zero', outName],
        ];
    }

    const { rotate, flip } = transformFor(edit);
    const crop = activeCrop(info, edit);
    const size = outputDimensions(info, edit);
    const video = [...ROTATE_FILTERS[rotate], ...(flip ? ['hflip'] : [])];
    if (crop) video.push(`crop=${crop.width}:${crop.height}:${crop.left}:${crop.top}`);
    video.push(`scale=${size.width}:${size.height}`, 'setsar=1');
    if (edit.speed !== 1) video.push(`setpts=PTS/${edit.speed}`);

    const audio = [...atempoChain(edit.speed)];
    if (edit.volume !== 1) audio.push(`volume=${edit.volume}`);

    const codecs =
        edit.format === 'webm'
            ? ['-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-crf', '32', '-b:v', '0']
            : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p'];
    const audioCodec = edit.format === 'webm' ? ['-c:a', 'libopus', '-b:a', '128k'] : ['-c:a', 'aac', '-b:a', '160k'];

    return [
        ...['-ss', seconds(edit.start), '-to', seconds(edit.end), '-i', inName],
        ...['-map', '0:v:0', '-vf', video.join(','), ...codecs],
        ...(edit.muted || !info.hasAudio
            ? ['-an']
            : ['-map', '0:a:0', ...(audio.length ? ['-af', audio.join(',')] : []), ...audioCodec]),
        ...(edit.format === 'mp4' ? ['-movflags', '+faststart'] : []),
        outName,
    ];
}
