import { assertDownloaded } from '@/lib/downloads';
import { whenCachingReady } from '@/lib/service-worker';
import type { EngineRequest, EngineResponse } from './engine.worker';
import type { ModelOption, ModelSpec } from './models';
import type { TimedText } from './windows';

export interface Engine {
    transcribe(audio: Float32Array, language: string): Promise<string>;
    /** The same with the time of each phrase, for audio holding several sentences. */
    transcribeTimed(audio: Float32Array, language: string): Promise<TimedText[]>;
    embed(audio: Float32Array): Promise<Float32Array>;
    /**
     * Writes a reply. `repetitionPenalty` above 1 keeps the model from repeating itself, which notes need; a
     * rewrite has to reuse the words of its text and keeps it at 1.
     */
    generate(
        prompt: string,
        maxTokens: number,
        onToken: (text: string) => void,
        repetitionPenalty?: number,
    ): Promise<string>;
    /** Stops the worker and frees its memory. A call still waiting is rejected. */
    dispose(): void;
}

/** Small models loop on the same line in long notes without it. */
const NOTES_REPETITION_PENALTY = 1.15;

function explain(message: string): string {
    // A bare number is how the runtime reports that it ran out of memory.
    if (/^\d+$/.test(message)) return 'Not enough memory for this model. Choose a smaller one.';
    if (/network|failed to fetch|load failed/i.test(message)) {
        return 'A model file is missing. Remove the model and download it again.';
    }
    return message;
}

/**
 * One model in its own worker, so disposing it frees all of its memory before the next one loads.
 * Calls are answered one at a time, in order.
 */
export async function createEngine(
    { spec, downloadId }: ModelOption,
    onProgress?: (percent: number) => void,
): Promise<Engine> {
    await assertDownloaded(downloadId);
    await whenCachingReady();
    // A first load that is short on memory often works the second time.
    return startEngine(spec, onProgress).catch(() => startEngine(spec, onProgress));
}

async function startEngine(spec: ModelSpec, onProgress?: (percent: number) => void): Promise<Engine> {
    const worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });
    const files = new Map<string, { loaded: number; total: number }>();
    let waiting: { resolve: (r: EngineResponse & { type: 'done' }) => void; reject: (e: Error) => void } | null = null;
    let onToken: ((text: string) => void) | null = null;
    let queue: Promise<unknown> = Promise.resolve();
    let disposed = false;

    const fail = (message: string) => {
        waiting?.reject(new Error(explain(message)));
        waiting = null;
    };
    worker.onerror = () => fail('The model stopped. This device may not have enough memory.');
    worker.onmessage = ({ data }: MessageEvent<EngineResponse>) => {
        if (data.type === 'progress') {
            files.set(data.file, data);
            let loaded = 0;
            let total = 0;
            files.forEach((file) => {
                loaded += file.loaded;
                total += file.total;
            });
            if (total > 0) onProgress?.(Math.round((loaded / total) * 100));
        } else if (data.type === 'token') onToken?.(data.text);
        else if (data.type === 'error') fail(data.error);
        else {
            waiting?.resolve(data);
            waiting = null;
        }
    };

    const call = (request: EngineRequest) => {
        const next = queue.then(
            () =>
                new Promise<EngineResponse & { type: 'done' }>((resolve, reject) => {
                    if (disposed) return reject(new Error('Stopped'));
                    waiting = { resolve, reject };
                    worker.postMessage(request);
                }),
        );
        queue = next.catch(() => undefined);
        return next;
    };

    const engine: Engine = {
        transcribe: async (audio, language) => (await call({ type: 'asr', audio, language })).text ?? '',
        transcribeTimed: async (audio, language) =>
            (await call({ type: 'asr', audio, language, timestamps: true })).chunks ?? [],
        embed: async (audio) => (await call({ type: 'embed', audio })).vector ?? new Float32Array(0),
        generate: async (prompt, maxTokens, listener, repetitionPenalty = NOTES_REPETITION_PENALTY) => {
            onToken = listener;
            return (await call({ type: 'generate', prompt, maxTokens, repetitionPenalty })).text ?? '';
        },
        dispose: () => {
            disposed = true;
            worker.terminate();
            fail('Stopped');
        },
    };

    try {
        await call({ type: 'load', spec });
    } catch (error) {
        engine.dispose();
        throw error;
    }
    return engine;
}
