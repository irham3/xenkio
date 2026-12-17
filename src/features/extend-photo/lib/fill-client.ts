import type { WorkerRequest, WorkerResponse } from '../types';

export interface FillEvents {
    download: (loaded: number, total: number) => void;
    progress: (done: number) => void;
}

/**
 * Owns the fill worker on the page side: Extend Photo and Move Object both send it a canvas to fill and
 * wait for the pixels back. The worker keeps its model loaded between runs; `stop` ends it.
 */
export function createFillClient() {
    let worker: Worker | null = null;
    let nextId = 0;

    const stop = () => {
        worker?.terminate();
        worker = null;
    };

    const run = (request: Omit<WorkerRequest, 'id'>, signal: AbortSignal, events: FillEvents) =>
        new Promise<ArrayBuffer>((resolve, reject) => {
            const id = nextId++;
            const active = (worker ??= new Worker(new URL('./extend.worker.ts', import.meta.url), { type: 'module' }));
            const abort = () => {
                stop();
                reject(signal.reason);
            };
            signal.addEventListener('abort', abort, { once: true });
            const settle = (finish: () => void) => {
                signal.removeEventListener('abort', abort);
                finish();
            };
            active.onerror = () =>
                settle(() => {
                    stop();
                    reject(new Error('The model stopped. Close other tabs and try again.'));
                });
            active.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
                if (data.id !== id) return;
                if (data.type === 'download') events.download(data.loaded, data.total);
                else if (data.type === 'progress') events.progress(data.done);
                else if (data.type === 'done') settle(() => resolve(data.pixels));
                else settle(() => reject(new Error(data.message)));
            };
            const { fine, coarse } = request;
            active.postMessage({ ...request, id }, [fine.pixels, fine.known, coarse.pixels, coarse.known]);
        });

    return { run, stop };
}
