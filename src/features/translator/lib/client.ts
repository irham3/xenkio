import { assertDownloaded } from '@/lib/downloads';
import { whenCachingReady } from '@/lib/service-worker';
import type { Language, TranslationModel } from '../models';
import type { TranslateResponse } from './translate.worker';

let worker: Worker | null = null;

function stop() {
    worker?.terminate();
    worker = null;
}

/** Translates the sentences in a worker, which is kept for the next run so the model loads once. */
export async function translate(
    model: TranslationModel,
    from: Language,
    to: Language,
    sentences: string[],
    signal: AbortSignal,
    onProgress: (done: number) => void,
): Promise<string[]> {
    await assertDownloaded(model.downloadId);
    await whenCachingReady();
    signal.throwIfAborted();
    if (sentences.length === 0) return [];
    const current = (worker ??= new Worker(new URL('./translate.worker.ts', import.meta.url), { type: 'module' }));
    let abort = () => {};
    try {
        return await new Promise<string[]>((resolve, reject) => {
            // Stopping ends the worker: a sentence being translated cannot be interrupted.
            abort = () => {
                stop();
                reject(signal.reason);
            };
            signal.addEventListener('abort', abort, { once: true });
            current.onerror = () => {
                stop();
                reject(new Error('The translation model could not start.'));
            };
            current.onmessage = ({ data }: MessageEvent<TranslateResponse>) => {
                if ('done' in data) onProgress(data.done);
                else if ('translated' in data) resolve(data.translated);
                else {
                    stop();
                    reject(new Error(data.error));
                }
            };
            const { repo, revision, multilingual } = model;
            current.postMessage({ model: { repo, revision, multilingual }, from, to, sentences });
        });
    } finally {
        signal.removeEventListener('abort', abort);
    }
}
