import { assertDownloaded } from '@/lib/downloads';
import { enginePath } from '@/lib/engine-path';

/** Runs one job in a fresh worker, which frees its WebAssembly memory when done. */
export async function runFontJob(op: 'subset' | 'woff2', args: unknown[]): Promise<Uint8Array> {
    await assertDownloaded('font');
    const worker = new Worker(enginePath('/vendor/font/worker.js'));
    try {
        return await new Promise((resolve, reject) => {
            worker.onmessage = ({ data }: MessageEvent<{ result?: Uint8Array; error?: string }>) => {
                if (data.result) resolve(data.result);
                else reject(new Error(data.error));
            };
            worker.onerror = () => reject(new Error('The font engine stopped. The file may be too large.'));
            worker.postMessage({ id: 0, op, args });
        });
    } finally {
        worker.terminate();
    }
}
