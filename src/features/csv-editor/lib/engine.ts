import { assertDownloaded } from '@/lib/downloads';
import type { AsyncDuckDB, AsyncDuckDBConnection } from '@duckdb/duckdb-wasm';
import type { Cell } from './writers';
import { enginePath } from '@/lib/engine-path';

const VENDOR = enginePath('/vendor/duckdb');

export interface EngineProgress {
    loaded: number;
    /** Size of the gzipped engine in bytes, when the server sends it. */
    total: number | null;
}

/** Thrown for a query the person cancelled, so callers can tell it apart from a real error. */
export class CancelledError extends Error {
    constructor() {
        super('Cancelled');
        this.name = 'CancelledError';
    }
}

function asCancelled(error: unknown): unknown {
    return error instanceof Error && /interrupt|cancel/i.test(error.message) ? new CancelledError() : error;
}

async function openEngine(onProgress: (progress: EngineProgress) => void): Promise<string> {
    const response = await fetch(`${VENDOR}/duckdb-eh.wasm.gz`);
    if (!response.ok || !response.body) {
        throw new Error(`The data engine did not open (HTTP ${response.status}). Download it again and reload.`);
    }
    const total = Number(response.headers.get('content-length')) || null;
    const reader = response.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let loaded = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.byteLength;
        onProgress({ loaded, total });
    }
    const packed = new Blob(chunks);
    const head = new Uint8Array(await packed.slice(0, 2).arrayBuffer());
    // A host may already have unpacked it with Content-Encoding: gzip; only gzip data starts with 1F 8B.
    const wasm =
        head[0] === 0x1f && head[1] === 0x8b
            ? await new Response(packed.stream().pipeThrough(new DecompressionStream('gzip'))).blob()
            : packed;
    return URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' }));
}

/** DuckDB running in a worker, with one connection for edits and queries and one for reading the grid. */
export class Engine {
    private readonly loaded = new Set<string>();

    private constructor(
        private readonly db: AsyncDuckDB,
        private readonly main: AsyncDuckDBConnection,
        private readonly reader: AsyncDuckDBConnection,
    ) {}

    static async start(onProgress: (progress: EngineProgress) => void): Promise<Engine> {
        await assertDownloaded('duckdb');
        const duckdb = await import('@duckdb/duckdb-wasm');
        const wasmUrl = await openEngine(onProgress);
        const worker = new Worker(`${VENDOR}/duckdb-browser-eh.worker.js`);
        const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
        try {
            await db.instantiate(wasmUrl);
        } finally {
            URL.revokeObjectURL(wasmUrl);
        }
        await db.open({
            query: { castBigIntToDouble: true, castDecimalToDouble: true, castTimestampToDate: true },
        });
        const main = await db.connect();
        const reader = await db.connect();
        // Parquet, JSON and Excel support load from this site, never from DuckDB's own servers.
        await main.query(
            `SET custom_extension_repository = '${location.origin}${VENDOR}/ext'; SET autoinstall_known_extensions = true; SET autoload_known_extensions = true;`,
        );
        return new Engine(db, main, reader);
    }

    /** Loads a vendored extension once. Autoload misses some uses, such as COPY ... (FORMAT xlsx). */
    async useExtension(name: 'excel'): Promise<void> {
        if (this.loaded.has(name)) return;
        await this.run(`INSTALL ${name}; LOAD ${name};`);
        this.loaded.add(name);
    }

    close(): Promise<void> {
        return this.db.terminate();
    }

    async registerFile(name: string, file: File): Promise<void> {
        const duckdb = await import('@duckdb/duckdb-wasm');
        await this.db.registerFileHandle(name, file, duckdb.DuckDBDataProtocol.BROWSER_FILEREADER, true);
    }

    async registerBuffer(name: string, bytes: Uint8Array): Promise<void> {
        await this.db.registerFileBuffer(name, bytes);
    }

    readFile(name: string): Promise<Uint8Array> {
        return this.db.copyFileToBuffer(name);
    }

    async dropFile(name: string): Promise<void> {
        await this.db.dropFile(name);
    }

    /** Runs statements on the edit connection. `cancel()` stops it. */
    async run(sql: string): Promise<void> {
        const stream = await this.send(this.main, sql);
        // Drain the result so the statement finishes before the next one starts.
        try {
            for await (const batch of stream) void batch;
        } catch (error) {
            throw asCancelled(error);
        }
    }

    /** Rows of a small result as plain objects, from the grid connection. */
    async rows<T = Record<string, unknown>>(sql: string, connection: 'main' | 'reader' = 'reader'): Promise<T[]> {
        const table = await (connection === 'main' ? this.main : this.reader).query(sql);
        return table.toArray().map((row) => row.toJSON() as T);
    }

    /** Rows as text cells, in column order. The query should cast its columns to VARCHAR. */
    async cells(sql: string, connection: 'main' | 'reader' = 'reader'): Promise<{ names: string[]; rows: Cell[][] }> {
        const table = await (connection === 'main' ? this.main : this.reader).query(sql);
        return { names: table.schema.fields.map((field) => field.name), rows: tableCells(table) };
    }

    /** Streams a query in batches of text cells; `onBatch` may return false to stop. */
    async stream(sql: string, onBatch: (rows: Cell[][], names: string[]) => void | Promise<void>): Promise<void> {
        const reader = await this.send(this.main, sql);
        try {
            for await (const batch of reader) {
                await onBatch(
                    tableCells(batch),
                    batch.schema.fields.map((field) => field.name),
                );
            }
        } catch (error) {
            throw asCancelled(error);
        }
    }

    /** Stops the statement running on the edit connection. */
    async cancel(): Promise<void> {
        await this.main.cancelSent();
    }

    private async send(connection: AsyncDuckDBConnection, sql: string) {
        try {
            return await connection.send(sql, true);
        } catch (error) {
            throw asCancelled(error);
        }
    }
}

interface ColumnarBatch {
    numRows: number;
    numCols: number;
    getChildAt(index: number): { get(row: number): unknown } | null;
}

function tableCells(batch: ColumnarBatch): Cell[][] {
    const columns = Array.from({ length: batch.numCols }, (_, index) => batch.getChildAt(index));
    const rows: Cell[][] = new Array(batch.numRows);
    for (let row = 0; row < batch.numRows; row++) {
        rows[row] = columns.map((column) => {
            const value = column?.get(row);
            return value === null || value === undefined ? null : String(value);
        });
    }
    return rows;
}
