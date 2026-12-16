import { PYODIDE_BASE, PYODIDE_INTEGRITY } from '@/lib/downloads/python';
import { enginePath } from '@/lib/engine-path';
import { whenCachingReady } from '@/lib/service-worker';
import type { Output } from './notebook';

export interface RunListener {
    status: (text: string) => void;
    output: (output: Output) => void;
}

export type RunResult = 'ok' | 'error' | 'stopped';

interface WorkerMessage {
    id: number;
    status?: string;
    output?: Output;
    done?: boolean;
    ok?: boolean;
}

/** One Python session in a worker. Variables live until `stop`. */
export class PythonKernel {
    private worker: Worker | null = null;
    private settle: ((result: RunResult) => void) | null = null;
    private id = 0;

    run(code: string, count: number, listener: RunListener): Promise<RunResult> {
        const id = ++this.id;
        return new Promise((resolve) => {
            this.settle = resolve;
            // The runtime files come from the download cache only once the service worker controls the page.
            void whenCachingReady().then(() => {
                // Stopped while waiting.
                if (this.settle !== resolve) return;
                const worker = (this.worker ??= new Worker(enginePath('/scripts/python-runner/worker.js')));
                worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
                    if (data.id !== id) return;
                    if (data.status) listener.status(data.status);
                    if (data.output) listener.output(data.output);
                    if (data.done) resolve(data.ok ? 'ok' : 'error');
                };
                worker.onerror = () => {
                    listener.output({
                        output_type: 'error',
                        traceback: ['Python stopped working. Run the cell again.'],
                    });
                    this.stop('error');
                };
                const engine = { base: PYODIDE_BASE, integrity: PYODIDE_INTEGRITY };
                worker.postMessage({ id, code, count, engine });
            });
        });
    }

    /** Ends the worker, and with it the running cell and every variable. */
    stop(result: RunResult = 'stopped'): void {
        this.worker?.terminate();
        this.worker = null;
        this.settle?.(result);
        this.settle = null;
    }
}
