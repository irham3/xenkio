import {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    Conversion,
    ConversionCanceledError,
    Input,
    Mp4OutputFormat,
    Output,
    QUALITY_HIGH,
    VideoSampleSink,
    getFirstEncodableVideoCodec,
    type VideoSample,
} from 'mediabunny';
import type { AnonymizationMode } from '../types';
import { applyAnonymization } from './anonymizer';
import { detectFaces } from './face-detection';
import { padRegion, trackFaces, type Region } from './tracking';

const UNREADABLE = 'This video could not be read. Try an MP4, MOV or WebM file.';
const UNSUPPORTED = 'This browser cannot edit video. Use a recent Chrome, Edge, Safari or Firefox.';
/** How long a face is bridged when the detector loses it, and carried on around its sightings, in seconds. */
const MAX_GAP_SECONDS = 0.6;
const HOLD_SECONDS = 0.5;
/** Lower than for photos: faces half out of frame score low, and nobody can draw the box by hand here. */
const VIDEO_SCORE_THRESHOLD = 0.35;
/** Every frame is scanned: 4K stays at the 16 tiles it used before, 1080p goes from 7 to 9 and 720p from 3 to 7. */
const VIDEO_MAX_TILES = 16;

export interface Cover {
    mode: AnonymizationMode;
    intensity: number;
    /** Share of the face box added on every side. */
    padding: number;
}

export interface VideoInfo {
    width: number;
    height: number;
    duration: number;
}

/** The faces to cover, frame by frame, in order of time. */
export interface Analysis {
    timestamps: number[];
    faces: Region[][];
}

async function withVideoTrack<T>(
    file: File,
    read: (sink: VideoSampleSink, info: VideoInfo, start: number) => Promise<T>,
): Promise<T> {
    if (typeof VideoDecoder === 'undefined') throw new Error(UNSUPPORTED);
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    try {
        const track = await input.getPrimaryVideoTrack().catch(() => null);
        if (!track || !(await track.canDecode())) throw new Error(UNREADABLE);
        const [duration, start] = await Promise.all([input.computeDuration(), track.getFirstTimestamp()]);
        const info = { width: track.displayWidth, height: track.displayHeight, duration };
        return await read(new VideoSampleSink(track), info, start);
    } finally {
        input.dispose();
    }
}

/** Puts a frame upright on a canvas of the video's display size. */
function paint(sample: VideoSample, canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    if (canvas.width !== sample.displayWidth) canvas.width = sample.displayWidth;
    if (canvas.height !== sample.displayHeight) canvas.height = sample.displayHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    sample.draw(ctx, 0, 0, canvas.width, canvas.height);
    return ctx;
}

function cover(target: CanvasRenderingContext2D, frame: HTMLCanvasElement, faces: Region[], style: Cover): void {
    const size = { width: frame.width, height: frame.height };
    const regions = faces.map((face) => padRegion(face, style.padding, size.width, size.height));
    const covered = applyAnonymization(
        target,
        frame,
        size,
        regions,
        style.mode,
        style.intensity,
        size.width,
        size.height,
    );
    if (covered !== regions.length) throw new Error('A face could not be covered. Try a smaller video.');
}

async function facesIn(frame: HTMLCanvasElement): Promise<Region[]> {
    const found = await detectFaces(frame, frame.width, frame.height, VIDEO_SCORE_THRESHOLD, VIDEO_MAX_TILES);
    return found.map(({ topLeft, bottomRight }) => ({
        x: topLeft[0],
        y: topLeft[1],
        width: bottomRight[0] - topLeft[0],
        height: bottomRight[1] - topLeft[1],
    }));
}

export function probe(file: File): Promise<VideoInfo> {
    return withVideoTrack(file, async (_sink, info) => info);
}

/** Draws the frame at `seconds` into `target` with its faces covered, and returns how many there were. */
export function previewFrame(file: File, seconds: number, target: HTMLCanvasElement, style: Cover): Promise<number> {
    return withVideoTrack(file, async (sink, _info, start) => {
        const sample = await sink.getSample(start + seconds);
        if (!sample) return 0;
        const frame = document.createElement('canvas');
        paint(sample, frame);
        sample.close();
        const faces = await facesIn(frame);
        target.width = frame.width;
        target.height = frame.height;
        const ctx = target.getContext('2d');
        if (ctx) cover(ctx, frame, faces, style);
        return faces.length;
    });
}

/** First pass: looks for faces in every frame, then links them over time. */
export function analyze(file: File, signal: AbortSignal, report: (ratio: number) => void): Promise<Analysis> {
    return withVideoTrack(file, async (sink, info, start) => {
        const timestamps: number[] = [];
        const found: Region[][] = [];
        const frame = document.createElement('canvas');
        for await (const sample of sink.samples()) {
            paint(sample, frame);
            const { timestamp } = sample;
            sample.close();
            signal.throwIfAborted();
            found.push(await facesIn(frame));
            timestamps.push(timestamp);
            report(Math.min(1, (timestamp - start) / info.duration));
        }
        if (found.length === 0) throw new Error(UNREADABLE);
        const fps = found.length / info.duration;
        const faces = trackFaces(found, {
            maxGap: Math.round(fps * MAX_GAP_SECONDS),
            hold: Math.round(fps * HOLD_SECONDS),
        });
        return { timestamps, faces };
    });
}

/** Index of the analysed frame closest in time. `timestamps` is ascending. */
function nearest(timestamps: number[], time: number): number {
    let low = 0;
    let high = timestamps.length - 1;
    while (low < high) {
        const mid = (low + high) >> 1;
        if (timestamps[mid] < time) low = mid + 1;
        else high = mid;
    }
    return low > 0 && time - timestamps[low - 1] < timestamps[low] - time ? low - 1 : low;
}

/** Second pass: writes an MP4 with the faces covered, the sound kept and the file's metadata tags left out. */
export async function render(
    file: File,
    { timestamps, faces }: Analysis,
    style: Cover,
    signal: AbortSignal,
    report: (ratio: number) => void,
): Promise<Blob> {
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    try {
        const track = await input.getPrimaryVideoTrack();
        if (!track) throw new Error(UNREADABLE);
        const codec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], {
            width: track.displayWidth,
            height: track.displayHeight,
        });
        if (!codec) throw new Error(UNSUPPORTED);

        const frame = document.createElement('canvas');
        const covered = document.createElement('canvas');
        const target = new BufferTarget();
        const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
        const conversion = await Conversion.init({
            input,
            output,
            // Only the tracks that were analysed: a second video track would go out uncovered.
            tracks: 'primary',
            // Timestamps stay as analysed.
            trim: { start: 0 },
            // Location, device and other tags would identify people as surely as a face.
            tags: {},
            video: {
                codec,
                quality: QUALITY_HIGH,
                forceTranscode: true,
                allowRotationMetadata: false,
                process: (sample) => {
                    paint(sample, frame);
                    if (covered.width !== frame.width) covered.width = frame.width;
                    if (covered.height !== frame.height) covered.height = frame.height;
                    const ctx = covered.getContext('2d');
                    if (!ctx) throw new Error('Could not get canvas context');
                    cover(ctx, frame, faces[nearest(timestamps, sample.timestamp)], style);
                    return covered;
                },
            },
        });
        const lostSound = conversion.discardedTracks.some(({ track: dropped }) => dropped.isAudioTrack());
        if (!conversion.isValid || lostSound) {
            throw new Error('This browser cannot keep the sound of this video. Try another browser or an MP4 file.');
        }
        signal.throwIfAborted();
        conversion.onProgress = (ratio) => report(Math.max(0, Math.min(1, ratio)));

        const stop = () => void conversion.cancel();
        signal.addEventListener('abort', stop, { once: true });
        try {
            await conversion.execute();
        } catch (err) {
            if (err instanceof ConversionCanceledError) signal.throwIfAborted();
            throw err;
        } finally {
            signal.removeEventListener('abort', stop);
        }
        if (!target.buffer) throw new Error('The video came out empty.');
        return new Blob([target.buffer], { type: 'video/mp4' });
    } finally {
        input.dispose();
    }
}
