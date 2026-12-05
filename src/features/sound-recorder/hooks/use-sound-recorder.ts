'use client';

import { useCallback } from 'react';
import { useMediaRecorder, type CaptureSource } from './use-media-recorder';
import type { RecorderSettings, RecordingFormat } from '../types';

const MIME_TYPES: Record<RecordingFormat, string[]> = {
    webm: ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'],
    mp4: ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'],
};

const ERROR_MESSAGES: Record<string, string> = {
    NotAllowedError: 'Microphone access was denied. Allow microphone permission and try again.',
    NotFoundError: 'No microphone was found.',
    NotReadableError: 'The microphone could not be opened. Another app may be using it.',
};

const describeError = (error: unknown) =>
    (error instanceof DOMException && ERROR_MESSAGES[error.name]) ||
    'Could not start recording. This browser may not support it.';

async function captureMicrophone(): Promise<CaptureSource> {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotSupportedError');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    return { stream, release: () => stream.getTracks().forEach((track) => track.stop()) };
}

export function useSoundRecorder() {
    const { startRecording, ...recorder } = useMediaRecorder();

    const start = useCallback(
        (settings: RecorderSettings) =>
            startRecording({
                capture: captureMicrophone,
                mimeTypes: MIME_TYPES[settings.format],
                filePrefix: 'recording',
                describeError,
            }),
        [startRecording],
    );

    return { ...recorder, startRecording: start };
}
