import type { Edit, Rotation, SourceInfo } from '../types';
import { centeredCrop, isFullFrame, outputSize, rotatedSize, type CropRect, type Size } from './crop';
import { nearestKeyframe } from './keyframes';

export function initialEdit(info: SourceInfo): Edit {
    return {
        start: 0,
        end: info.duration,
        crop: null,
        aspect: 'free',
        rotation: 0,
        flipH: false,
        flipV: false,
        speed: 1,
        volume: 1,
        muted: false,
        resize: null,
        format: 'mp4',
        exact: false,
    };
}

/** The frame the crop is drawn on: the source after rotation. */
export function editFrame(info: SourceInfo, edit: Edit): Size {
    return rotatedSize(info, edit.rotation);
}

/** The crop to apply, or null when it keeps the whole frame. */
export function activeCrop(info: SourceInfo, edit: Edit): CropRect | null {
    if (!edit.crop) return null;
    const frame = editFrame(info, edit);
    return isFullFrame(edit.crop, frame) ? null : edit.crop;
}

/** Rotation and a horizontal flip that together give the edit's rotation and flips (a vertical flip is a half turn plus a horizontal flip). */
export function transformFor(edit: Edit): { rotate: Rotation; flip: boolean } {
    const rotate = ((edit.rotation + (edit.flipV ? 180 : 0)) % 360) as Rotation;
    return { rotate, flip: edit.flipH !== edit.flipV };
}

export function outputDimensions(info: SourceInfo, edit: Edit): Size {
    const crop = activeCrop(info, edit) ?? centeredCrop(editFrame(info, edit), null);
    return outputSize(crop, edit.resize);
}

/** Length of the result in seconds. */
export function outputDuration(edit: Edit, start = edit.start): number {
    return Math.max(0, edit.end - start) / edit.speed;
}

export interface LosslessPlan {
    /** Where a lossless cut would start, or null when it is not possible. */
    start: number | null;
    /** Why the export has to re-encode; null when it does not. */
    reason: string | null;
}

/** Codecs a WebM file can hold, so their frames can be copied into one. */
const WEBM_VIDEO = new Set(['vp8', 'vp9', 'av1']);
const WEBM_AUDIO = new Set(['opus', 'vorbis']);

const fitsWebm = (info: SourceInfo, edit: Edit) =>
    WEBM_VIDEO.has(info.videoCodec ?? '') && (edit.muted || !info.hasAudio || WEBM_AUDIO.has(info.audioCodec ?? ''));

/**
 * Whether the export can copy the frames as they are. Trimming, muting and (in MP4) quarter turns need no re-encode;
 * the cut then starts on the keyframe nearest the in point.
 */
export function planLossless(info: SourceInfo, edit: Edit): LosslessPlan {
    const fail = (reason: string): LosslessPlan => ({ start: null, reason });
    if (activeCrop(info, edit)) return fail('Cropping re-encodes the video.');
    if (edit.flipH || edit.flipV) return fail('Flipping re-encodes the video.');
    if (edit.format === 'webm' && !fitsWebm(info, edit)) return fail('Changing to WebM re-encodes the video.');
    if (edit.rotation !== 0 && edit.format !== 'mp4') return fail('Rotating a WebM re-encodes the video.');
    if (edit.speed !== 1) return fail('Changing speed re-encodes the video.');
    if (!edit.muted && edit.volume !== 1) return fail('Changing volume re-encodes the audio.');
    const size = outputDimensions(info, edit);
    const frame = editFrame(info, edit);
    if (size.width < frame.width - 1 || size.height < frame.height - 1) return fail('Resizing re-encodes the video.');
    if (edit.exact) return fail('Exact cut re-encodes the video.');
    const start = nearestKeyframe(info.keyframes, edit.start, edit.end);
    if (start === null) return fail('This video has no keyframe inside the cut.');
    return { start, reason: null };
}

/** True when the edit changes anything at all. */
export function hasChanges(info: SourceInfo, edit: Edit): boolean {
    const base = initialEdit(info);
    return (
        edit.start > 0.001 ||
        edit.end < info.duration - 0.001 ||
        activeCrop(info, edit) !== null ||
        edit.rotation !== base.rotation ||
        edit.flipH ||
        edit.flipV ||
        edit.speed !== 1 ||
        edit.volume !== 1 ||
        edit.muted ||
        outputDimensions(info, edit).width !== outputDimensions(info, base).width ||
        edit.format !== base.format
    );
}

/** `holiday.mov` becomes `holiday-edited.mp4`. */
export function outputName(sourceName: string, format: Edit['format'], suffix = 'edited'): string {
    const stem = sourceName.replace(/\.[^/.]+$/, '') || 'video';
    return `${stem}-${suffix}.${format}`;
}
