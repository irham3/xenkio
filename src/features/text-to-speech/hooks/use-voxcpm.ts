import { useCallback } from 'react';
import { VOXCPM, type VoxRequest, type VoxVoice } from '../voxcpm';
import { useNaturalSpeech } from './use-natural-speech';
import { sentenceChunks } from './use-kokoro';

const createWorker = () => new Worker(new URL('../lib/voxcpm.worker.ts', import.meta.url), { type: 'module' });

/** Speaks with VoxCPM2 in a worker that keeps the model between speeches, so only the first one waits. */
export function useVoxcpm() {
    const speech = useNaturalSpeech({ createWorker, stopsByMessage: true });
    const { speak: start } = speech;

    const speak = useCallback(
        (text: string, voice: VoxVoice) =>
            start(VOXCPM.downloadId, {
                chunks: sentenceChunks(text),
                voice,
                // The same text gives the same speech, and the voice stays the same through the sentences.
                seed: 1234,
            } satisfies VoxRequest),
        [start],
    );

    return { ...speech, speak };
}
