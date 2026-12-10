import { useDownloaded } from '@/lib/downloads/use-downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DEFAULT_WHISPER_MODEL, WHISPER_SAMPLE_RATE, type WhisperModelId } from '../constants';
import type { TranscriptChunk, WhisperRequest, WhisperResponse } from '../types';
import { useLeaveGuard } from '@/lib/leave-guard';

export type WhisperPhase = 'idle' | 'loading-model' | 'recording' | 'decoding' | 'transcribing';

interface WhisperResult {
    text: string;
    chunks: TranscriptChunk[];
}

/** Where a queue of files stands. */
export interface TranscribeQueue {
    /** 1-based position of the file being worked on */
    position: number;
    total: number;
    name: string;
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
/** `model` is null until the saved choice is known. Nothing starts until that model is downloaded. */
export function useWhisper(
    language: string,
    model: WhisperModelId | null,
    /** `label` names the file the text came from when several files are transcribed in a row. */
    onResult: (result: WhisperResult, label: string | null) => void,
) {
    const modelSaved = useDownloaded(`whisper-${model ?? DEFAULT_WHISPER_MODEL}`) && model !== null;
    const [phase, setPhase] = useState<WhisperPhase>('idle');
    const [progress, setProgress] = useState(0);
    const [transcribeProgress, setTranscribeProgress] = useState(0);
    const [device, setDevice] = useState<'webgpu' | 'wasm' | null>(null);
    const [isPreloading, setIsPreloading] = useState(true);
    const [queue, setQueue] = useState<TranscribeQueue | null>(null);
    useLeaveGuard(phase !== 'idle' || queue !== null);

    const workerRef = useRef<Promise<Worker> | null>(null);
    const fileProgressRef = useRef(new Map<string, { loaded: number; total: number }>());
    const recorderRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const onResultRef = useRef(onResult);
    // The worker answers one request at a time, in order; this settles the request that is waiting for its answer.
    const pendingRef = useRef<{ label: string | null; settle: () => void } | null>(null);
    const deviceRef = useRef(device);
    const stoppedRef = useRef(false);

    useEffect(() => {
        onResultRef.current = onResult;
        deviceRef.current = device;
    }, [onResult, device]);

    useEffect(
        () => () => {
            stoppedRef.current = true;
        },
        [],
    );

    const stopStream = useCallback(() => {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
    }, []);

    useEffect(() => {
        if (!model || !modelSaved) return;
        const files = fileProgressRef.current;
        let worker: Worker | undefined;
        let disposed = false;
        const handleMessage = (event: MessageEvent<WhisperResponse>) => {
            const message = event.data;
            switch (message.type) {
                case 'progress': {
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
                case 'result': {
                    const pending = pendingRef.current;
                    pendingRef.current = null;
                    setPhase('idle');
                    if (!message.text) toast.info('No speech was recognised in this audio');
                    else onResultRef.current(message, pending?.label ?? null);
                    pending?.settle();
                    break;
                }
                case 'error': {
                    const pending = pendingRef.current;
                    pendingRef.current = null;
                    setIsPreloading(false);
                    setPhase('idle');
                    toast.error('Transcription failed', { description: message.error });
                    pending?.settle();
                    break;
                }
            }
        };
        // The worker starts after the offline cache is active, then reads the saved model.
        const ready = whenCachingReady().then(() => {
            worker = new Worker(new URL('../lib/whisper.worker.ts', import.meta.url), { type: 'module' });
            worker.onmessage = handleMessage;
            if (disposed) worker.terminate();
            else worker.postMessage({ type: 'load', model } satisfies WhisperRequest);
            return worker;
        });
        workerRef.current = ready;
        return () => {
            // Back to "starting" for whichever model is chosen next.
            files.clear();
            setProgress(0);
            setDevice(null);
            setIsPreloading(true);
            disposed = true;
            worker?.terminate();
            // A request that was waiting for this worker will never be answered
            pendingRef.current?.settle();
            pendingRef.current = null;
            recorderRef.current?.stop();
            stopStream();
        };
    }, [model, modelSaved, stopStream]);

    /** Transcribes one recording or file and resolves once its text has been delivered or it has failed. */
    const transcribe = useCallback(
        async (blob: Blob, label: string | null = null): Promise<void> => {
            if (!model || !modelSaved) return;
            setPhase('decoding');
            setTranscribeProgress(0);
            let audio: Float32Array;
            try {
                audio = await decodeToMono16k(blob);
            } catch {
                setPhase('idle');
                toast.error(label ? `Could not read audio from ${label}` : 'Could not read audio from this file', {
                    description:
                        'It may have no audio track, use a format this browser cannot play, or be too large to open in one tab.',
                });
                return;
            }
            setPhase(deviceRef.current ? 'transcribing' : 'loading-model');
            const request: WhisperRequest = { type: 'transcribe', model, audio, language: language.split('-')[0] };
            const worker = await workerRef.current;
            if (!worker) return;
            await new Promise<void>((settle) => {
                pendingRef.current = { label, settle };
                worker.postMessage(request, [audio.buffer]);
            });
        },
        [language, model, modelSaved],
    );

    /** Transcribes files one after another; the model handles one at a time. */
    const transcribeFiles = useCallback(
        async (files: File[]) => {
            stoppedRef.current = false;
            for (const [index, file] of files.entries()) {
                if (stoppedRef.current) break;
                setQueue({ position: index + 1, total: files.length, name: file.name });
                await transcribe(file, files.length > 1 ? file.name : null);
            }
            setQueue(null);
        },
        [transcribe],
    );

    /** Skips the files still waiting; the one being transcribed finishes. */
    const stopQueue = useCallback(() => {
        stoppedRef.current = true;
    }, []);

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

    return {
        phase,
        queue,
        progress,
        transcribeProgress,
        device,
        isPreloading: modelSaved && isPreloading,
        modelSaved,
        startRecording,
        stopRecording,
        transcribeFiles,
        stopQueue,
    };
}
