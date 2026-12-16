import { useCallback, useEffect, useRef, useState } from 'react';
import { assertDownloaded } from '@/lib/downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { KOKORO_MODELS, type KokoroRequest, type KokoroResponse, type KokoroSize, type KokoroVoice } from '../kokoro';
import { splitIntoChunks } from './use-text-to-speech';

type Status = 'idle' | 'preparing' | 'playing' | 'paused';

/** One chunk per sentence, so the first audio does not wait for a second sentence to be generated. */
export function sentenceChunks(text: string): string[] {
    return text.split(/(?<=[.!?])\s+|\n+/).flatMap((sentence) => (sentence.trim() ? splitIntoChunks(sentence) : []));
}

/** Speaks with the Kokoro model in a worker and plays each sentence as soon as it is ready. */
export function useKokoro() {
    const [status, setStatus] = useState<Status>('idle');
    const [error, setError] = useState<string | null>(null);
    const workerRef = useRef<Worker | null>(null);
    const audioRef = useRef<AudioContext | null>(null);
    // True while the worker is still making audio; stopping then means ending the worker.
    const generatingRef = useRef(false);
    const sizeRef = useRef<KokoroSize | null>(null);

    const stop = useCallback(() => {
        if (generatingRef.current) {
            workerRef.current?.terminate();
            workerRef.current = null;
            generatingRef.current = false;
        }
        void audioRef.current?.close();
        audioRef.current = null;
        setStatus('idle');
    }, []);

    useEffect(
        () => () => {
            workerRef.current?.terminate();
            workerRef.current = null;
            void audioRef.current?.close();
            audioRef.current = null;
        },
        [],
    );

    const speak = useCallback(
        async (text: string, size: KokoroSize, voice: KokoroVoice, speed: number) => {
            stop();
            setError(null);
            // Made before the first await, while the click still allows audio to start.
            const context = new AudioContext();
            audioRef.current = context;
            setStatus('preparing');

            const fail = (message: string) => {
                stop();
                workerRef.current?.terminate();
                workerRef.current = null;
                setError(message);
            };

            try {
                await assertDownloaded(KOKORO_MODELS[size].downloadId);
                await whenCachingReady();
            } catch (cause) {
                if (audioRef.current === context) fail(cause instanceof Error ? cause.message : String(cause));
                return;
            }
            if (audioRef.current !== context) return;
            if (sizeRef.current !== size) {
                workerRef.current?.terminate();
                workerRef.current = null;
                sizeRef.current = size;
            }

            const worker = (workerRef.current ??= new Worker(new URL('../lib/kokoro.worker.ts', import.meta.url), {
                type: 'module',
            }));
            let playAt = 0;
            let waiting = 0;
            const finishIfSilent = () => {
                if (audioRef.current === context && !generatingRef.current && waiting === 0) stop();
            };

            worker.onmessage = ({ data }: MessageEvent<KokoroResponse>) => {
                if (audioRef.current !== context) return;
                if (data.type === 'error') {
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
                    setStatus(context.state === 'suspended' ? 'paused' : 'playing');
                }
            };
            worker.onerror = () => {
                fail('The speech engine could not start.');
            };

            generatingRef.current = true;
            worker.postMessage({ size, chunks: sentenceChunks(text), voice, speed } satisfies KokoroRequest);
        },
        [stop],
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
        speak,
        pause,
        resume,
        stop,
    };
}
