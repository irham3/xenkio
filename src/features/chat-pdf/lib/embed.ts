import { assertDownloaded } from '@/lib/downloads';
import { whenCachingReady } from '@/lib/service-worker';
import type { Embedder } from '../models';
import type { EmbedResponse } from './embed.worker';

let worker: Worker | null = null;

function stop() {
    worker?.terminate();
    worker = null;
}

/** One vector for each text, from the search model in a worker that is kept for the next question. */
export async function embed(
    { repo, revision, downloadId }: Embedder,
    texts: string[],
    signal: AbortSignal,
    onProgress?: (done: number) => void,
): Promise<Float32Array[]> {
    await assertDownloaded(downloadId);
    await whenCachingReady();
    signal.throwIfAborted();
    const current = (worker ??= new Worker(new URL('./embed.worker.ts', import.meta.url), { type: 'module' }));
    let abort = () => {};
    try {
        return await new Promise<Float32Array[]>((resolve, reject) => {
            abort = () => {
                stop();
                reject(signal.reason);
            };
            signal.addEventListener('abort', abort, { once: true });
            current.onerror = () => {
                stop();
                reject(new Error('The search model could not start.'));
            };
            current.onmessage = ({ data }: MessageEvent<EmbedResponse>) => {
                if ('done' in data) onProgress?.(data.done);
                else if ('vectors' in data) resolve(data.vectors);
                else {
                    stop();
                    reject(new Error(data.error));
                }
            };
            current.postMessage({ repo, revision, texts });
        });
    } finally {
        signal.removeEventListener('abort', abort);
    }
}
