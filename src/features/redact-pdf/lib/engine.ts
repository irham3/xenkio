/** MuPDF runs in a worker served from this site (see scripts/vendor-workers.mjs). */
import { assertDownloaded } from '@/lib/downloads';
import type { RedactRequest, RedactResult } from '../worker/redact-core.mjs';
import { enginePath } from '@/lib/engine-path';

const WORKER_URL = enginePath('/vendor/mupdf/worker.mjs');

type Reply = { ready?: boolean; result?: RedactResult; error?: string };

interface Engine {
    worker: Worker;
    ready: Promise<void>;
}

let engine: Engine | null = null;

function drop() {
    engine?.worker.terminate();
    engine = null;
}

function waitFor<T>(worker: Worker, pick: (reply: Reply) => T | undefined): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        const done = () => {
            worker.removeEventListener('message', onMessage);
            worker.removeEventListener('error', onError);
        };
        const onMessage = ({ data }: MessageEvent<Reply>) => {
            const value = pick(data);
            if (value === undefined && !data.error) return;
            done();
            if (value === undefined) reject(new Error(data.error));
            else resolve(value);
        };
        const onError = () => {
            done();
            reject(new Error('The redaction engine could not start'));
        };
        worker.addEventListener('message', onMessage);
        worker.addEventListener('error', onError);
    });
}

/** Starts the downloaded engine ahead of time so that exporting does not wait for it. */
export function loadEngine(): Engine {
    if (engine) return engine;
    const worker = new Worker(WORKER_URL, { type: 'module' });
    const ready = waitFor(worker, (reply) => reply.ready).then(() => undefined);
    engine = { worker, ready };
    // A failed start is dropped, so the next try starts it again.
    ready.catch(drop);
    return engine;
}

/** Redacts in the worker. Aborting stops the worker at once. */
export async function redactInWorker(
    source: Uint8Array,
    request: RedactRequest,
    signal: AbortSignal,
    onReady: () => void,
): Promise<RedactResult> {
    await assertDownloaded('mupdf');
    signal.throwIfAborted();
    const { worker, ready } = loadEngine();
    let abort: () => void = () => {};
    const aborted = new Promise<never>((_, reject) => {
        abort = () => {
            drop();
            reject(signal.reason);
        };
        signal.addEventListener('abort', abort, { once: true });
    });
    try {
        await Promise.race([ready, aborted]);
        onReady();
        const reply = waitFor(worker, (data) => data.result);
        const bytes = source.slice();
        worker.postMessage({ bytes, request }, [bytes.buffer]);
        return await Promise.race([reply, aborted]);
    } catch (error) {
        // MuPDF's memory is not reliable after a failure.
        drop();
        throw error;
    } finally {
        signal.removeEventListener('abort', abort);
    }
}
