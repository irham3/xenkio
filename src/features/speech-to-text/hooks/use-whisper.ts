import { whenCachingReady } from '@/lib/service-worker';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { WHISPER_SAMPLE_RATE, type WhisperModelId } from '../constants';
import type { TranscriptChunk, WhisperRequest, WhisperResponse } from '../types';
import { useLeaveGuard } from '@/lib/leave-guard';

export type WhisperPhase = 'idle' | 'loading-model' | 'recording' | 'decoding' | 'transcribing';

interface WhisperResult {
    text: string;
    chunks: TranscriptChunk[];
}

/** Decodes any audio/video file the browser can play into 16 kHz mono samples for Whisper. */
async function decodeToMono16k(blob: Blob): Promise<Float32Array> {
    const context = new AudioContext({ sampleRate: WHISPER_SAMPLE_RATE });
    try {
        const buffer = await context.decodeAudioData(await blob.arrayBuffer());
        if (buffer.numberOfChannels === 1) return buffer.getChannelData(0);
        const mono = new Float32Array(buffer.length);
        for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
            const data = buffer.getChannelData(channel);
            for (let i = 0; i < data.length; i++) mono[i] += data[i] / buffer.numberOfChannels;
        }
        return mono;
    } finally {
        void context.close();
    }
}

/** On-device speech recognition with Whisper running in a Web Worker. Audio never leaves the tab. */
/** `model` is null until the saved choice is known, so the wrong model is never downloaded first. */
export function useWhisper(language: string, model: WhisperModelId | null, onResult: (result: WhisperResult) => void) {
    const [phase, setPhase] = useState<WhisperPhase>('idle');
    const [progress, setProgress] = useState(0);
    const [transcribeProgress, setTranscribeProgress] = useState(0);
    const [device, setDevice] = useState<'webgpu' | 'wasm' | null>(null);
    const [isPreloading, setIsPreloading] = useState(true);
    useLeaveGuard(phase !== 'idle');

    const workerRef = useRef<Promise<Worker> | null>(null);
    const fileProgressRef = useRef(new Map<string, { loaded: number; total: number }>());
    const recorderRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const onResultRef = useRef(onResult);

    useEffect(() => {
        onResultRef.current = onResult;
    }, [onResult]);

    const stopStream = useCallback(() => {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
    }, []);

    useEffect(() => {
        if (!model) return;
        const downloads = fileProgressRef.current;
        let worker: Worker | undefined;
        let disposed = false;
        const handleMessage = (event: MessageEvent<WhisperResponse>) => {
            const message = event.data;
            switch (message.type) {
                case 'progress': {
                    const files = fileProgressRef.current;
                    files.set(message.file, { loaded: message.loaded, total: message.total });
                    let loaded = 0;
                    let total = 0;
                    files.forEach((file) => {
                        loaded += file.loaded;
                        total += file.total;
                    });
                    setProgress(total > 0 ? Math.round((loaded / total) * 100) : 0);
                    break;
                }
                case 'transcribing':
                    setTranscribeProgress(Math.round((message.done / message.total) * 100));
                    break;
                case 'ready':
                    setDevice(message.device);
                    setIsPreloading(false);
                    setPhase((current) => (current === 'loading-model' ? 'transcribing' : current));
                    break;
                case 'result':
                    setPhase('idle');
                    if (!message.text) toast.info('No speech was recognised in this audio');
                    else onResultRef.current(message);
                    break;
                case 'error':
                    setIsPreloading(false);
                    setPhase('idle');
                    toast.error('Transcription failed', { description: message.error });
                    break;
            }
        };
        // The worker starts after the offline cache is active, then downloads the model right away
        // so it is saved for offline use before the user records or uploads anything.
        const ready = whenCachingReady().then(() => {
            worker = new Worker(new URL('../lib/whisper.worker.ts', import.meta.url), { type: 'module' });
            worker.onmessage = handleMessage;
            if (disposed) worker.terminate();
            else worker.postMessage({ type: 'load', model } satisfies WhisperRequest);
            return worker;
        });
        workerRef.current = ready;
        return () => {
            // Back to "downloading" for whichever model is chosen next.
            downloads.clear();
            setProgress(0);
            setDevice(null);
            setIsPreloading(true);
            disposed = true;
            worker?.terminate();
            recorderRef.current?.stop();
            stopStream();
        };
    }, [model, stopStream]);

    const transcribe = useCallback(
        async (blob: Blob) => {
            if (!model) return;
            setPhase('decoding');
            setTranscribeProgress(0);
            let audio: Float32Array;
            try {
                audio = await decodeToMono16k(blob);
            } catch {
                setPhase('idle');
                toast.error('Could not read audio from this file', {
                    description:
                        'It may have no audio track, use a format this browser cannot play, or be too large to open in one tab.',
                });
                return;
            }
            setPhase(device ? 'transcribing' : 'loading-model');
            const request: WhisperRequest = { type: 'transcribe', model, audio, language: language.split('-')[0] };
            void workerRef.current?.then((worker) => worker.postMessage(request, [audio.buffer]));
        },
        [device, language, model],
    );

    const startRecording = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;
            const recorder = new MediaRecorder(stream);
            const parts: Blob[] = [];
            recorder.ondataavailable = (event) => parts.push(event.data);
            recorder.onstop = () => {
                stopStream();
                recorderRef.current = null;
                void transcribe(new Blob(parts, { type: recorder.mimeType }));
            };
            recorderRef.current = recorder;
            recorder.start();
            setPhase('recording');
        } catch (error) {
            stopStream();
            const denied = error instanceof DOMException && error.name === 'NotAllowedError';
            toast.error(
                denied
                    ? 'Microphone access is blocked. Allow it in the address bar, then try again.'
                    : 'Could not start the microphone',
            );
        }
    }, [stopStream, transcribe]);

    const stopRecording = useCallback(() => {
        recorderRef.current?.stop();
    }, []);

    return { phase, progress, transcribeProgress, device, isPreloading, startRecording, stopRecording, transcribe };
}
