import { useState, useRef, useEffect, useCallback } from 'react';
import {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    Conversion,
    ConversionCanceledError,
    Input,
    Mp4OutputFormat,
    Output,
    getFirstEncodableAudioCodec,
    getFirstEncodableVideoCodec,
    type ConversionAudioOptions,
} from 'mediabunny';
import { useLeaveGuard } from '@/lib/leave-guard';
import { CompressionSettings, CompressionResult } from '../types';

class CancelledError extends Error {
    constructor() {
        super('Compression cancelled');
    }
}

export function isCancelledError(err: unknown): boolean {
    return err instanceof CancelledError;
}

const UNSUPPORTED = 'This browser cannot compress video. Use a recent Chrome, Edge, Safari or Firefox.';

/** libx264-style encoders need even dimensions. */
const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

interface EncodeOptions {
    targetKbps: number;
    resolution: string;
    audioMode: CompressionSettings['audioMode'];
    audioBitrate: number;
}

export function useVideoCompressor() {
    const conversionRef = useRef<Conversion | null>(null);
    const cancelledRef = useRef(false);
    const [progress, setProgress] = useState(0);
    const [isCompressing, setIsCompressing] = useState(false);

    const cancel = useCallback(() => {
        cancelledRef.current = true;
        void conversionRef.current?.cancel();
    }, []);

    // Stop a running encode when the user leaves the page
    useEffect(() => cancel, [cancel]);
    useLeaveGuard(isCompressing, cancel);

    /** One WebCodecs transcode pass (hardware accelerated where the device has it). */
    const encode = async (
        file: File,
        { targetKbps, resolution, audioMode, audioBitrate }: EncodeOptions,
    ): Promise<Blob> => {
        const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
        try {
            const track = await input.getPrimaryVideoTrack();
            if (!track) throw new Error('This file has no video track.');
            if (cancelledRef.current) throw new CancelledError();

            // Never upscale; keep the aspect ratio
            const sourceHeight = track.displayHeight;
            const height = resolution === 'original' ? sourceHeight : Math.min(Number(resolution), sourceHeight);
            const width = even((track.displayWidth * height) / sourceHeight);
            const evenHeight = even(height);

            const codec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], {
                width,
                height: evenHeight,
            });
            if (!codec) throw new Error(UNSUPPORTED);

            let audio: ConversionAudioOptions = {};
            if (audioMode === 'remove') {
                audio = { discard: true };
            } else if (audioMode === 'compress') {
                const audioCodec = await getFirstEncodableAudioCodec(['aac', 'opus']);
                audio = { codec: audioCodec ?? undefined, bitrate: audioBitrate * 1000, forceTranscode: true };
            }

            const output = new Output({
                format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
                target: new BufferTarget(),
            });
            const conversion = await Conversion.init({
                input,
                output,
                video: {
                    codec,
                    width,
                    height: evenHeight,
                    fit: 'fill',
                    bitrate: targetKbps * 1000,
                    forceTranscode: true,
                },
                audio,
            });
            if (!conversion.isValid)
                throw new Error('This video format is not supported. Try an MP4, MOV or WebM file.');
            conversionRef.current = conversion;
            conversion.onProgress = (ratio) => setProgress(Math.round(Math.max(0, Math.min(1, ratio)) * 100));

            try {
                await conversion.execute();
            } catch (err) {
                if (err instanceof ConversionCanceledError) throw new CancelledError();
                throw err;
            } finally {
                conversionRef.current = null;
            }

            const buffer = output.target.buffer;
            if (!buffer || buffer.byteLength < 1000) throw new Error('Compression produced an empty file.');
            return new Blob([buffer], { type: 'video/mp4' });
        } finally {
            input.dispose();
        }
    };

    /** Throws on failure (message is user-facing) or with a cancelled error (see isCancelledError). */
    const compressVideo = async (file: File, settings: CompressionSettings): Promise<CompressionResult> => {
        if (typeof VideoEncoder === 'undefined') throw new Error(UNSUPPORTED);

        cancelledRef.current = false;
        setIsCompressing(true);
        setProgress(0);
        const startTime = Date.now();

        try {
            const probe = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
            let duration: number;
            try {
                duration = await probe.computeDuration();
            } catch {
                throw new Error('This video could not be read. Try a different file.');
            } finally {
                probe.dispose();
            }

            if (!Number.isFinite(duration) || duration <= 0)
                throw new Error('This video could not be read. Try a different file.');

            const originalKbps = (file.size * 8) / duration / 1000;
            const audioKbps = settings.audioMode === 'compress' ? settings.audioBitrate : 0;
            const targetKbps = Math.max(50, Math.round(originalKbps * settings.ratio - audioKbps));
            const options = {
                resolution: settings.resolution,
                audioMode: settings.audioMode,
                audioBitrate: settings.audioBitrate,
            };

            let blob = await encode(file, { ...options, targetKbps });

            // Already efficient source: one more pass at a much lower bitrate
            if (blob.size >= file.size) {
                setProgress(0);
                blob = await encode(file, { ...options, targetKbps: Math.max(50, Math.round(targetKbps * 0.4)) });
            }

            return {
                url: URL.createObjectURL(blob),
                blob,
                size: blob.size,
                fileName: `compressed_${file.name.replace(/\.[^/.]+$/, '')}.mp4`,
                timeTaken: Date.now() - startTime,
            };
        } finally {
            setIsCompressing(false);
        }
    };

    return { isCompressing, progress, compressVideo, cancel };
}
