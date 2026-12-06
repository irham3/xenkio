import { CompressionSettings, SourceInfo } from '../types';

/** Lowest video bitrate worth encoding. */
export const MIN_VIDEO_KBPS = 50;
// Frame rate is not read from the file, so quality is judged as if it were 30 fps.
const ASSUMED_FPS = 30;
// Bitrate needed for the same look falls slower than the pixel count does.
const AREA_EXPONENT = 0.75;

/** libx264-style encoders need even dimensions. */
const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

export type QualityHint = 'good' | 'soft' | 'low';

export interface OutputPlan {
    width: number;
    height: number;
    /** Video bitrate to encode at */
    kbps: number;
    /** Expected file size, including audio */
    bytes: number;
    /** The goal asked for less than the lowest workable bitrate */
    clamped: boolean;
    quality: QualityHint;
}

/** The shorter side of a frame: the number a "1080p" label refers to, whether the video is wide or tall. */
export const shortSide = (size: { width: number; height: number }) => Math.min(size.width, size.height);

/**
 * Output dimensions: a resolution such as 1080 sets the shorter side, so a 1080x1920 phone video and a 1920x1080
 * clip are both Full HD. Never upscales, keeps the aspect ratio.
 */
export function outputDimensions(source: Pick<SourceInfo, 'width' | 'height'>, resolution: string) {
    const short = shortSide(source);
    const target = resolution === 'original' ? short : Math.min(Number(resolution), short);
    const scale = target / short;
    return { width: even(source.width * scale), height: even(source.height * scale) };
}

/** Works out the encode settings and the expected result for a source and the chosen options. */
export function planOutput(source: SourceInfo, settings: CompressionSettings): OutputPlan {
    const { width, height } = outputDimensions(source, settings.resolution);
    const audioKbps = settings.audioMode === 'compress' ? settings.audioBitrate : 0;

    let totalKbps: number;
    if (settings.targetBytes !== null) {
        totalKbps = (settings.targetBytes * 8) / source.duration / 1000;
    } else {
        const originalKbps = (source.size * 8) / source.duration / 1000;
        const areaShare = (width * height) / (source.width * source.height);
        totalKbps = originalKbps * settings.ratio * Math.pow(areaShare, AREA_EXPONENT);
    }

    const wanted = totalKbps - audioKbps;
    const kbps = Math.max(MIN_VIDEO_KBPS, Math.round(wanted));
    const bitsPerPixel = (kbps * 1000) / (width * height * ASSUMED_FPS);

    return {
        width,
        height,
        kbps,
        bytes: Math.round(((kbps + audioKbps) * 1000 * source.duration) / 8),
        clamped: wanted < MIN_VIDEO_KBPS,
        quality: bitsPerPixel < 0.025 ? 'low' : bitsPerPixel < 0.04 ? 'soft' : 'good',
    };
}
