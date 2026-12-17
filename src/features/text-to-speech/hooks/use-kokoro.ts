import { useCallback, useRef } from 'react';
import { KOKORO_MODELS, type KokoroRequest, type KokoroSize, type KokoroVoice } from '../kokoro';
import { useNaturalSpeech } from './use-natural-speech';
import { splitIntoChunks } from './use-text-to-speech';

/** One chunk per sentence, so the first audio does not wait for a second sentence to be generated. */
export function sentenceChunks(text: string): string[] {
    return text.split(/(?<=[.!?])\s+|\n+/).flatMap((sentence) => (sentence.trim() ? splitIntoChunks(sentence) : []));
}

const createWorker = () => new Worker(new URL('../lib/kokoro.worker.ts', import.meta.url), { type: 'module' });

/** Speaks with the Kokoro model in a worker and plays each sentence as soon as it is ready. */
export function useKokoro() {
    const speech = useNaturalSpeech({ createWorker });
    const sizeRef = useRef<KokoroSize | null>(null);
    const { speak: start, reset } = speech;

    const speak = useCallback(
        async (text: string, size: KokoroSize, voice: KokoroVoice, speed: number) => {
            // The worker holds one size; the other size needs its own.
            if (sizeRef.current !== size) {
                reset();
                sizeRef.current = size;
            }
            await start(KOKORO_MODELS[size].downloadId, {
                size,
                chunks: sentenceChunks(text),
                voice,
                speed,
            } satisfies KokoroRequest);
        },
        [start, reset],
    );

    return { ...speech, speak };
}
