'use client';

import { useCallback } from 'react';
import { toast } from 'sonner';
import { useMediaRecorder, type CaptureSource } from '@/features/sound-recorder/hooks/use-media-recorder';
import type { RecordingFormat } from '@/features/sound-recorder/types';

export type VideoQuality = 'low' | 'medium' | 'high';

export interface RecordingSettings {
    includeAudio: boolean;
    includeSystemAudio: boolean;
    format: RecordingFormat;
    quality: VideoQuality;
}

export const DEFAULT_SETTINGS: RecordingSettings = {
    includeAudio: false,
    includeSystemAudio: true,
    format: 'webm',
    quality: 'high',
};

const BITRATES: Record<VideoQuality, number> = {
    low: 1_000_000,
    medium: 2_500_000,
    high: 5_000_000,
};

const WEBM_TYPES = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];

const MIME_TYPES: Record<RecordingFormat, string[]> = {
    webm: [...WEBM_TYPES, 'video/mp4'],
    mp4: ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', ...WEBM_TYPES],
};

function describeError(error: unknown): string {
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
        return 'Screen sharing was cancelled or denied.';
    }
    return 'Could not start screen recording. Mobile browsers and some older browsers do not support it.';
}

async function captureScreen({ includeAudio, includeSystemAudio }: RecordingSettings): Promise<CaptureSource> {
    if (!navigator.mediaDevices?.getDisplayMedia) throw new DOMException('', 'NotSupportedError');
    const display = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30 } },
        audio: includeSystemAudio,
    });
    const streams = [display];
    let context: AudioContext | null = null;
    const release = () => {
        streams.forEach((stream) => stream.getTracks().forEach((track) => track.stop()));
        if (context && context.state !== 'closed') void context.close();
    };

    try {
        if (includeSystemAudio && display.getAudioTracks().length === 0) {
            toast.info('No system audio was shared. Recording continues without it.');
        }
        if (includeAudio) {
            try {
                streams.push(await navigator.mediaDevices.getUserMedia({ audio: true }));
            } catch {
                toast.warning('Microphone unavailable. Recording continues without it.');
            }
        }

        const withAudio = streams.filter((stream) => stream.getAudioTracks().length > 0);
        let audioTracks = withAudio.flatMap((stream) => stream.getAudioTracks());
        // MediaRecorder keeps only one audio track, so system audio and microphone must be mixed.
        if (withAudio.length > 1) {
            context = new AudioContext();
            const mix = context.createMediaStreamDestination();
            for (const stream of withAudio) context.createMediaStreamSource(stream).connect(mix);
            void context.resume();
            audioTracks = mix.stream.getAudioTracks();
        }

        return { stream: new MediaStream([...display.getVideoTracks(), ...audioTracks]), release };
    } catch (error) {
        release();
        throw error;
    }
}

export function useScreenRecorder() {
    const { startRecording, ...recorder } = useMediaRecorder();

    const start = useCallback(
        (settings: RecordingSettings) =>
            startRecording({
                capture: () => captureScreen(settings),
                mimeTypes: MIME_TYPES[settings.format],
                videoBitsPerSecond: BITRATES[settings.quality],
                filePrefix: 'screen-recording',
                describeError,
            }),
        [startRecording],
    );

    return { ...recorder, startRecording: start };
}
