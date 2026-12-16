import { assertDownloaded } from '@/lib/downloads';
import { enginePath } from '@/lib/engine-path';

export interface Entity {
    name: string;
    type: 'table' | 'view';
    sql: string | null;
}

export interface Rows {
    columns: string[];
    rows: (string | null)[][];
}

export interface Page extends Rows {
    more: boolean;
}

/** One database in its own worker. Disposing it is also how a long query is stopped. */
export function createDatabase() {
    let worker: Worker | null = null;
    let next = 0;
    const waiting = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();

    const fail = (message: string) => {
        for (const job of waiting.values()) job.reject(new Error(message));
        waiting.clear();
    };

    const call = async <T>(op: string, args: unknown[], transfer: Transferable[] = []): Promise<T> => {
        await assertDownloaded('sqlite');
        if (!worker) {
            worker = new Worker(enginePath('/vendor/sqlite/worker.js'));
            worker.onmessage = ({ data }: MessageEvent<{ id: number; result?: unknown; error?: string }>) => {
                const job = waiting.get(data.id);
                waiting.delete(data.id);
                if (data.error === undefined) job?.resolve(data.result);
                else job?.reject(new Error(data.error));
            };
            worker.onerror = () => fail('The database engine stopped. The file may be too large for this device.');
        }
        const id = next++;
        const reply = new Promise((resolve, reject) => waiting.set(id, { resolve, reject }));
        worker.postMessage({ id, op, args }, transfer);
        return reply as Promise<T>;
    };

    return {
        open: (bytes: ArrayBuffer) => call<Entity[]>('open', [bytes], [bytes]),
        page: (sql: string, offset: number, limit: number) => call<Page>('page', [sql, offset, limit]),
        all: (sql: string) => call<Rows>('all', [sql]),
        dispose: () => {
            worker?.terminate();
            worker = null;
            fail('Stopped');
        },
    };
}

export type Database = ReturnType<typeof createDatabase>;
