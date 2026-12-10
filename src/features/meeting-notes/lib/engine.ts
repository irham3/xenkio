import { whenCachingReady } from '@/lib/service-worker';
import type { EngineRequest, EngineResponse } from './engine.worker';
import type { ModelSpec } from './models';

export interface Engine {
    transcribe(audio: Float32Array, language: string): Promise<string>;
    embed(audio: Float32Array): Promise<Float32Array>;
    generate(prompt: string, maxTokens: number, onToken: (text: string) => void): Promise<string>;
    /** Stops the worker and frees its memory. A call still waiting is rejected. */
    dispose(): void;
}

/**
 * One model in its own worker, so disposing it frees all of its memory before the next one loads.
 * Calls are answered one at a time, in order.
 */
export async function createEngine(spec: ModelSpec, onProgress?: (percent: number) => void): Promise<Engine> {
    await whenCachingReady();
    const worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });
    const files = new Map<string, { loaded: number; total: number }>();
    let waiting: { resolve: (r: EngineResponse & { type: 'done' }) => void; reject: (e: Error) => void } | null = null;
    let onToken: ((text: string) => void) | null = null;
    let queue: Promise<unknown> = Promise.resolve();
    let disposed = false;

    const fail = (message: string) => {
        // A bare number is how the runtime reports that it ran out of memory.
        waiting?.reject(
            new Error(/^\d+$/.test(message) ? 'Not enough memory for this model. Choose a smaller one.' : message),
        );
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
        embed: async (audio) => (await call({ type: 'embed', audio })).vector ?? new Float32Array(0),
        generate: async (prompt, maxTokens, listener) => {
            onToken = listener;
            return (await call({ type: 'generate', prompt, maxTokens })).text ?? '';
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
