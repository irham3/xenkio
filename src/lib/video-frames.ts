// Reads a video frame by frame and writes it back out with each frame redrawn, sound kept. Shared by the tools
// that change what is in the picture (face anonymizer, auto frame).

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
    type MetadataTags,
    type VideoSample,
} from 'mediabunny';

export const UNREADABLE = 'This video could not be read. Try an MP4, MOV or WebM file.';
export const UNSUPPORTED = 'This browser cannot edit video. Use a recent Chrome, Edge, Safari or Firefox.';

export interface VideoInfo {
    width: number;
    height: number;
    duration: number;
}

export async function withVideoTrack<T>(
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

export function probe(file: File): Promise<VideoInfo> {
    return withVideoTrack(file, async (_sink, info) => info);
}

/** Puts a frame upright on a canvas of the video's display size. */
export function paint(sample: VideoSample, canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    if (canvas.width !== sample.displayWidth) canvas.width = sample.displayWidth;
    if (canvas.height !== sample.displayHeight) canvas.height = sample.displayHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    sample.draw(ctx, 0, 0, canvas.width, canvas.height);
    return ctx;
}

/** Index of the closest time in `timestamps`, which is ascending. */
export function nearest(timestamps: number[], time: number): number {
    let low = 0;
    let high = timestamps.length - 1;
    while (low < high) {
        const mid = (low + high) >> 1;
        if (timestamps[mid] < time) low = mid + 1;
        else high = mid;
    }
    return low > 0 && time - timestamps[low - 1] < timestamps[low] - time ? low - 1 : low;
}

export interface Redraw {
    /** Draws one frame of the result. */
    process: (sample: VideoSample) => HTMLCanvasElement;
    /** Size of the frames `process` returns, when it is not the source size. */
    size?: { width: number; height: number };
    /** Metadata tags to write. Left out, the source's tags are copied. */
    tags?: MetadataTags;
}

/** Writes an MP4 of the primary video track redrawn frame by frame, with the sound kept and timestamps unchanged. */
export async function redrawVideo(
    file: File,
    { process, size, tags }: Redraw,
    signal: AbortSignal,
    report: (ratio: number) => void,
): Promise<Blob> {
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    try {
        const track = await input.getPrimaryVideoTrack();
        if (!track) throw new Error(UNREADABLE);
        const out = size ?? { width: track.displayWidth, height: track.displayHeight };
        const codec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], out);
        if (!codec) throw new Error(UNSUPPORTED);

        const target = new BufferTarget();
        const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
        const conversion = await Conversion.init({
            input,
            output,
            // Only the track that was analysed: a second video track would go out unchanged.
            tracks: 'primary',
            trim: { start: 0 },
            ...(tags && { tags }),
            video: {
                codec,
                quality: QUALITY_HIGH,
                forceTranscode: true,
                allowRotationMetadata: false,
                ...(size && { processedWidth: size.width, processedHeight: size.height }),
                process,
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
