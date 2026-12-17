import { useCallback, useEffect, useRef, useState } from 'react';
import { assertDownloaded } from '@/lib/downloads';
import { whenCachingReady } from '@/lib/service-worker';

type Status = 'idle' | 'preparing' | 'playing' | 'paused';

/** What a speech worker sends back; the progress note is optional. */
export type SpeechMessage =
    | { type: 'status'; text: string }
    | { type: 'audio'; samples: Float32Array<ArrayBuffer>; rate: number }
    | { type: 'done' }
    | { type: 'error'; error: string };

interface Options {
    /** Starts the worker for one engine. */
    createWorker: () => Worker;
    /** A worker that can be told to stop keeps its model; the others are ended and start over. */
    stopsByMessage?: boolean;
}

/** Speaks with a model in a worker and plays each piece of audio as soon as it is ready. */
export function useNaturalSpeech({ createWorker, stopsByMessage = false }: Options) {
    const [status, setStatus] = useState<Status>('idle');
    const [error, setError] = useState<string | null>(null);
    const [note, setNote] = useState<string | null>(null);
    const workerRef = useRef<Worker | null>(null);
    const audioRef = useRef<AudioContext | null>(null);
    // True while the worker is still making audio.
    const generatingRef = useRef(false);

    const endWorker = useCallback(() => {
        workerRef.current?.terminate();
        workerRef.current = null;
    }, []);

    const stop = useCallback(() => {
        if (generatingRef.current) {
            if (stopsByMessage) workerRef.current?.postMessage({ type: 'stop' });
            else endWorker();
            generatingRef.current = false;
        }
        void audioRef.current?.close();
        audioRef.current = null;
        setNote(null);
        setStatus('idle');
    }, [endWorker, stopsByMessage]);

    useEffect(
        () => () => {
            endWorker();
            void audioRef.current?.close();
            audioRef.current = null;
        },
        [endWorker],
    );

    /** Ends the worker, so the next speech starts the engine this hook was not using before. */
    const reset = endWorker;

    const speak = useCallback(
        async (downloadId: string, request: object) => {
            stop();
            setError(null);
            // Made before the first await, while the click still allows audio to start.
            const context = new AudioContext();
            audioRef.current = context;
            setStatus('preparing');

            const fail = (message: string) => {
                stop();
                endWorker();
                setError(message);
            };

            try {
                await assertDownloaded(downloadId);
                await whenCachingReady();
            } catch (cause) {
                if (audioRef.current === context) fail(cause instanceof Error ? cause.message : String(cause));
                return;
            }
            if (audioRef.current !== context) return;

            const worker = (workerRef.current ??= createWorker());
            let playAt = 0;
            let waiting = 0;
            const finishIfSilent = () => {
                if (audioRef.current === context && !generatingRef.current && waiting === 0) stop();
            };

            worker.onmessage = ({ data }: MessageEvent<SpeechMessage>) => {
                if (audioRef.current !== context) return;
                if (data.type === 'status') {
                    setNote(data.text);
                } else if (data.type === 'error') {
                    fail(`Speech generation failed: ${data.error}`);
                } else if (data.type === 'done') {
                    generatingRef.current = false;
                    finishIfSilent();
                } else {
                    const buffer = context.createBuffer(1, data.samples.length, data.rate);
                    buffer.copyToChannel(data.samples, 0);
                    const source = context.createBufferSource();
                    source.buffer = buffer;
                    source.connect(context.destination);
                    source.onended = () => {
                        waiting -= 1;
                        finishIfSilent();
                    };
                    playAt = Math.max(context.currentTime, playAt);
                    source.start(playAt);
                    playAt += buffer.duration;
                    waiting += 1;
                    setNote(null);
                    setStatus(context.state === 'suspended' ? 'paused' : 'playing');
                }
            };
            worker.onerror = () => {
                fail('The speech engine could not start.');
            };

            generatingRef.current = true;
            worker.postMessage(request);
        },
        [createWorker, endWorker, stop],
    );

    const pause = useCallback(() => {
        void audioRef.current?.suspend();
        setStatus('paused');
    }, []);

    const resume = useCallback(() => {
        void audioRef.current?.resume();
        setStatus('playing');
    }, []);

    return {
        isSpeaking: status !== 'idle',
        isPaused: status === 'paused',
        isPreparing: status === 'preparing',
        error,
        note,
        speak,
        reset,
        pause,
        resume,
        stop,
    };
}
