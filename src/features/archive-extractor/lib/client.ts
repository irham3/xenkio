import { assertDownloaded } from '@/lib/downloads';
import { enginePath } from '@/lib/engine-path';

export interface ArchiveFile {
    /** Position in the archive, which is how the worker finds it again. */
    index: number;
    path: string;
    size: number;
}

export interface Listing {
    files: ArchiveFile[];
    /** Links and other entries that are not files. */
    skipped: number;
    /** A password is needed to unpack the files. */
    locked: boolean;
}

interface Reply {
    ready?: true;
    id: number;
    result?: unknown;
    error?: string;
}

/** One archive in its own worker. Disposing it is also how a long job is stopped. */
export function createArchive() {
    let worker: Worker | null = null;
    let started: Promise<Worker> | null = null;
    let next = 0;
    const waiting = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();
    let failStart: ((error: Error) => void) | null = null;

    const fail = (message: string) => {
        failStart?.(new Error(message));
        for (const job of waiting.values()) job.reject(new Error(message));
        waiting.clear();
    };

    const start = () =>
        new Promise<Worker>((resolve, reject) => {
            failStart = reject;
            const created = new Worker(enginePath('/vendor/libarchive/worker.js'), { type: 'module' });
            worker = created;
            created.onmessage = ({ data }: MessageEvent<Reply>) => {
                if (data.ready) {
                    resolve(created);
                    return;
                }
                const job = waiting.get(data.id);
                waiting.delete(data.id);
                if (data.error === undefined) job?.resolve(data.result);
                else job?.reject(new Error(data.error));
            };
            created.onerror = () => fail('The archive engine stopped. The file may be too large for this device.');
        });

    const call = async <T>(op: string, args: unknown[], transfer: Transferable[] = []): Promise<T> => {
        await assertDownloaded('libarchive');
        started ??= start();
        const target = await started;
        const id = next++;
        const reply = new Promise((resolve, reject) => waiting.set(id, { resolve, reject }));
        target.postMessage({ id, op, args }, transfer);
        return reply as Promise<T>;
    };

    return {
        open: (bytes: ArrayBuffer) => call<Listing>('open', [bytes], [bytes]),
        file: (index: number, password: string) => call<Blob>('file', [index, password]),
        zip: (password: string) => call<Blob>('zip', [password]),
        dispose: () => {
            worker?.terminate();
            worker = null;
            fail('Stopped');
        },
    };
}

export type Archive = ReturnType<typeof createArchive>;
