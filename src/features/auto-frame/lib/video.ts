import type { VideoSample } from 'mediabunny';
import { detectFaces } from '@/features/face-anonymizer/lib/face-detection';
import { trackFaces, type Region } from '@/features/face-anonymizer/lib/tracking';
import { nearest, paint, redrawVideo, UNREADABLE, withVideoTrack } from '@/lib/video-frames';
import { CUT_LEVEL, findCuts, type Crop, type Size } from './camera-path';

/** Faces are looked for this often. The tracker fills the frames in between. */
const SCANS_PER_SECOND = 10;
/** A face the detector loses for this long is still followed. */
const MAX_GAP_SECONDS = 0.6;
const SCORE_THRESHOLD = 0.45;
/** Fewer tiles than the anonymizer: a face too small to find is too small to frame on. */
const MAX_TILES = 4;

/** Where the faces are, frame by frame, in order of time. */
export interface Analysis {
    timestamps: number[];
    faces: Region[][];
    fps: number;
    frame: Size;
    /** Frames that start a new shot. */
    cuts: number[];
}

/** Tiny grey copies of each frame are compared to spot cuts. */
const THUMB = { width: 32, height: 18 };

/** Mean grey-level difference between this frame and the previous thumbnail, which it then replaces. */
function differ(sample: VideoSample, thumb: CanvasRenderingContext2D, previous: Float32Array): number {
    sample.draw(thumb, 0, 0, THUMB.width, THUMB.height);
    const pixels = thumb.getImageData(0, 0, THUMB.width, THUMB.height).data;
    let total = 0;
    for (let i = 0; i < previous.length; i++) {
        const grey = 0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2];
        total += Math.abs(grey - previous[i]);
        previous[i] = grey;
    }
    return total / previous.length;
}

async function facesIn(frame: HTMLCanvasElement): Promise<Region[]> {
    const found = await detectFaces(frame, frame.width, frame.height, SCORE_THRESHOLD, MAX_TILES);
    return found.map(({ topLeft, bottomRight }) => ({
        x: topLeft[0],
        y: topLeft[1],
        width: bottomRight[0] - topLeft[0],
        height: bottomRight[1] - topLeft[1],
    }));
}

/** Reads every frame once, looks for faces ten times a second and links them over time. */
export function analyze(file: File, signal: AbortSignal, report: (ratio: number) => void): Promise<Analysis> {
    return withVideoTrack(file, async (sink, info, start) => {
        const timestamps: number[] = [];
        const found: Region[][] = [];
        const diffs: number[] = [];
        const frame = document.createElement('canvas');
        const thumbCanvas = Object.assign(document.createElement('canvas'), THUMB);
        const thumb = thumbCanvas.getContext('2d', { willReadFrequently: true });
        if (!thumb) throw new Error('Could not get canvas context');
        const previous = new Float32Array(THUMB.width * THUMB.height);
        let nextScan = -Infinity;
        for await (const sample of sink.samples()) {
            const { timestamp } = sample;
            const diff = differ(sample, thumb, previous);
            diffs.push(found.length === 0 ? 0 : diff);
            // A likely cut is scanned at once, so the new shot is framed from its first frame.
            const scan = timestamp >= nextScan || diff > CUT_LEVEL;
            if (scan) paint(sample, frame);
            sample.close();
            signal.throwIfAborted();
            if (scan) nextScan = timestamp + 1 / SCANS_PER_SECOND - 1e-3;
            found.push(scan ? await facesIn(frame) : []);
            timestamps.push(timestamp);
            report(Math.min(1, (timestamp - start) / info.duration));
        }
        if (found.length === 0) throw new Error(UNREADABLE);
        const fps = found.length / info.duration;
        const faces = trackFaces(found, { maxGap: Math.round(fps * MAX_GAP_SECONDS), hold: 0 });
        return {
            timestamps,
            faces,
            fps,
            frame: { width: info.width, height: info.height },
            cuts: findCuts(diffs),
        };
    });
}

/** Draws one crop of `source` filling `target`. */
export function drawCrop(target: HTMLCanvasElement, source: CanvasImageSource, crop: Crop): void {
    const ctx = target.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, target.width, target.height);
}

/** Writes the MP4 seen through the moving crop, sound kept. */
export function render(
    file: File,
    timestamps: number[],
    crops: Crop[],
    size: Size,
    signal: AbortSignal,
    report: (ratio: number) => void,
): Promise<Blob> {
    const frame = document.createElement('canvas');
    const framed = document.createElement('canvas');
    framed.width = size.width;
    framed.height = size.height;
    const process = (sample: VideoSample) => {
        paint(sample, frame);
        drawCrop(framed, frame, crops[nearest(timestamps, sample.timestamp)]);
        return framed;
    };
    return redrawVideo(file, { process, size }, signal, report);
}
