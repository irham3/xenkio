import type { DiffusionRequest, WorkerRequest, WorkerResponse } from '../types';

export interface FillEvents {
    download: (loaded: number, total: number) => void;
    progress: (done: number) => void;
}

/**
 * Owns one model worker on the page side: the caller sends it a canvas and waits for the pixels back. The worker
 * keeps its model loaded between runs; `stop` ends it.
 */
export function createWorkerClient<Request extends { id: number }>(
    start: () => Worker,
    transfer: (request: Omit<Request, 'id'>) => Transferable[],
) {
    let worker: Worker | null = null;
    let nextId = 0;

    const stop = () => {
        worker?.terminate();
        worker = null;
    };

    const run = (request: Omit<Request, 'id'>, signal: AbortSignal, events: FillEvents) =>
        new Promise<ArrayBuffer>((resolve, reject) => {
            const id = nextId++;
            const active = (worker ??= start());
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
            active.postMessage({ ...request, id }, transfer(request));
        });

    return { run, stop };
}

/** The MI-GAN fill worker that Extend Photo's Quick model and Move Object share. */
export const createFillClient = () =>
    createWorkerClient<WorkerRequest>(
        () => new Worker(new URL('./extend.worker.ts', import.meta.url), { type: 'module' }),
        ({ fine, coarse }) => [fine.pixels, fine.known, coarse.pixels, coarse.known],
    );

/** The Stable Diffusion worker behind Extend Photo's Best model. */
export const createDiffusionClient = () =>
    createWorkerClient<DiffusionRequest>(
        () => new Worker(new URL('./diffusion.worker.ts', import.meta.url), { type: 'module' }),
        ({ frame }) => [frame.pixels, frame.known],
    );
