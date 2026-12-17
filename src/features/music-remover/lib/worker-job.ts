import type { WorkerRequest, WorkerResponse } from '../types';

export interface SeparationOutput {
    channels: Float32Array[];
    sampleRate: number;
    provider: string;
}

/** A worker that loads the models and runs them. It keeps each loaded model for its next request. */
export function createSeparationWorker(): Worker {
    return new Worker(new URL('./music-remover.worker.ts', import.meta.url), { type: 'module' });
}

/**
 * Sends one request and waits for its answer. `percent` is null while the model is still loading.
 * Requests must not overlap on one worker.
 */
export function runWorkerJob(
    worker: Worker,
    request: WorkerRequest,
    onProgress: (percent: number | null, text: string) => void,
): Promise<SeparationOutput> {
    return new Promise((resolve, reject) => {
        worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
            const msg = event.data;
            if (msg.type === 'STATUS') onProgress(null, msg.text);
            else if (msg.type === 'PROGRESS') onProgress(msg.percent, msg.text);
            else if (msg.type === 'DONE')
                resolve({ channels: msg.channels, sampleRate: msg.sampleRate, provider: msg.provider });
            else reject(new Error(msg.error));
        };
        worker.onerror = () => reject(new Error('Audio separation worker crashed.'));
        worker.postMessage(request);
    });
}
