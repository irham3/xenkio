import type { AspectId, CropRect } from './lib/crop';

export type Rotation = 0 | 90 | 180 | 270;
export type OutputFormat = 'mp4' | 'webm';
/** Short side of the output in pixels, or null to keep the size. */
export type ResizeTarget = null | 720 | 1080;

/** Everything a person can change. Undo and redo step through copies of this. */
export interface Edit {
    /** In and out points, in seconds of the source. */
    start: number;
    end: number;
    /** Null keeps the whole frame. In pixels of the frame after rotation and flips. */
    crop: CropRect | null;
    aspect: AspectId;
    rotation: Rotation;
    flipH: boolean;
    flipV: boolean;
    /** Playback speed, 0.25 to 4. */
    speed: number;
    /** 1 keeps the level; 0 to 2. */
    volume: number;
    muted: boolean;
    resize: ResizeTarget;
    format: OutputFormat;
    /** Re-encode even when a lossless cut is possible, so the cut lands on the exact frame. */
    exact: boolean;
}

/** What the editor learns about a video when it opens. */
export interface SourceInfo {
    name: string;
    size: number;
    duration: number;
    /** Display size, with the file's own rotation already applied. */
    width: number;
    height: number;
    frameRate: number;
    hasAudio: boolean;
    videoCodec: string | null;
    audioCodec: string | null;
    /** Keyframe times in seconds, ascending. */
    keyframes: number[];
}

export interface ExportResult {
    blob: Blob;
    fileName: string;
    duration: number;
    width: number;
    height: number;
    /** True when the frames were copied without re-encoding. */
    lossless: boolean;
    /** Which engine did the work. */
    engine: 'webcodecs' | 'ffmpeg';
    timeTaken: number;
    /** Why a lossless export was not possible, when one was expected. */
    note: string | null;
}

export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4] as const;

export type ExportState =
    | { status: 'idle' }
    | { status: 'running'; progress: number }
    | { status: 'done'; result: ExportResult; url: string }
    | { status: 'error'; message: string; needsEngine: boolean };
