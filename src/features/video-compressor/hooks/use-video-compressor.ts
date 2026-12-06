import { useState, useRef, useEffect, useCallback } from 'react';
import {
    ALL_FORMATS,
    BufferTarget,
    Conversion,
    ConversionCanceledError,
    Input,
    Mp4OutputFormat,
    Output,
    StreamTarget,
    getFirstEncodableAudioCodec,
    getFirstEncodableVideoCodec,
    type ConversionAudioOptions,
} from 'mediabunny';
import { useLeaveGuard } from '@/lib/leave-guard';
import { CompressionSettings, CompressionResult } from '../types';
import { VideoInput } from '../lib/inputs';
import { MIN_VIDEO_KBPS, planOutput, type OutputPlan } from '../lib/plan';
import { probeVideo } from '../lib/probe';
import { useWakeLock } from './use-wake-lock';

class CancelledError extends Error {
    constructor() {
        super('Compression cancelled');
    }
}

export function isCancelledError(err: unknown): boolean {
    return err instanceof CancelledError;
}

const UNSUPPORTED = 'This browser cannot compress video. Use a recent Chrome, Edge, Safari or Firefox.';

interface EncodeOptions {
    targetKbps: number;
    width: number;
    height: number;
    audioMode: CompressionSettings['audioMode'];
    audioBitrate: number;
}

interface EncodedFile {
    /** The result held in memory; null when it was written straight to disk. */
    blob: Blob | null;
    size: number;
    savedAs: string | null;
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
    useWakeLock(isCompressing);

    /**
     * One WebCodecs transcode pass (hardware accelerated where the device has it). With a file handle the output is
     * streamed to disk, so its size is not bound by memory; without one it is built in memory.
     */
    const encode = async (
        video: VideoInput,
        { targetKbps, width, height, audioMode, audioBitrate }: EncodeOptions,
        handle: FileSystemFileHandle | null,
    ): Promise<EncodedFile> => {
        const input = new Input({ source: video.open(), formats: ALL_FORMATS });
        const writable = handle ? await handle.createWritable() : null;
        try {
            const track = await input.getPrimaryVideoTrack();
            if (!track) throw new Error('This file has no video track.');
            if (cancelledRef.current) throw new CancelledError();

            const codec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width, height });
            if (!codec) throw new Error(UNSUPPORTED);

            let audio: ConversionAudioOptions = {};
            if (audioMode === 'remove') {
                audio = { discard: true };
            } else if (audioMode === 'compress') {
                const audioCodec = await getFirstEncodableAudioCodec(['aac', 'opus']);
                audio = { codec: audioCodec ?? undefined, bitrate: audioBitrate * 1000, forceTranscode: true };
            }

            const buffer = new BufferTarget();
            const output = writable
                ? new Output({ format: new Mp4OutputFormat(), target: new StreamTarget(writable, { chunked: true }) })
                : new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: buffer });
            const conversion = await Conversion.init({
                input,
                output,
                video: {
                    codec,
                    width,
                    height,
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

            if (handle) {
                const saved = await handle.getFile();
                if (saved.size < 1000) throw new Error('Compression produced an empty file.');
                return { blob: null, size: saved.size, savedAs: handle.name };
            }
            const bytes = buffer.buffer;
            if (!bytes || bytes.byteLength < 1000) throw new Error('Compression produced an empty file.');
            return { blob: new Blob([bytes], { type: 'video/mp4' }), size: bytes.byteLength, savedAs: null };
        } catch (err) {
            // Nothing reaches the chosen file until the stream closes, so aborting leaves it as it was
            await writable?.abort().catch(() => undefined);
            throw err;
        } finally {
            input.dispose();
        }
    };

    /**
     * Throws on failure (message is user-facing) or with a cancelled error (see isCancelledError).
     * Pass a file handle to write the result straight to disk instead of memory.
     */
    const compressVideo = async (
        video: VideoInput,
        settings: CompressionSettings,
        handle: FileSystemFileHandle | null = null,
    ): Promise<CompressionResult> => {
        if (typeof VideoEncoder === 'undefined') throw new Error(UNSUPPORTED);

        cancelledRef.current = false;
        setIsCompressing(true);
        setProgress(0);
        const startTime = Date.now();

        try {
            const plan: OutputPlan = planOutput(await probeVideo(video), settings);
            const options = {
                width: plan.width,
                height: plan.height,
                audioMode: settings.audioMode,
                audioBitrate: settings.audioBitrate,
            };

            let encoded = await encode(video, { ...options, targetKbps: plan.kbps }, handle);

            // Already efficient source: one more pass at a much lower bitrate
            if (encoded.size >= video.size) {
                setProgress(0);
                const lower = Math.max(MIN_VIDEO_KBPS, Math.round(plan.kbps * 0.4));
                encoded = await encode(video, { ...options, targetKbps: lower }, handle);
            }

            return {
                url: encoded.blob ? URL.createObjectURL(encoded.blob) : null,
                blob: encoded.blob,
                size: encoded.size,
                savedAs: encoded.savedAs,
                fileName: outputName(video.name),
                timeTaken: Date.now() - startTime,
            };
        } finally {
            setIsCompressing(false);
        }
    };

    return { isCompressing, progress, compressVideo, cancel };
}

/** Name the compressed file gets, also used as the suggested name in the save dialog. */
export function outputName(sourceName: string): string {
    return `compressed_${sourceName.replace(/\.[^/.]+$/, '')}.mp4`;
}
