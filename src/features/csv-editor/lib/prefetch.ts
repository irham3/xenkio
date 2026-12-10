import { prefetchFiles } from '@/lib/prefetch';

/** The database engine the CSV editor downloads on first use, and the extensions it loads later. */
export async function prefetchCsvEngine(): Promise<void> {
    const base = '/vendor/duckdb';
    // The version folder matches DUCKDB_ENGINE in scripts/vendor-workers.mjs.
    const extensions = ['parquet', 'json', 'excel'].map((name) => `ext/v1.4.3/wasm_eh/${name}.duckdb_extension.wasm`);
    await prefetchFiles(
        ['duckdb-eh.wasm.gz', 'duckdb-browser-eh.worker.js', ...extensions].map((file) => `${base}/${file}`),
    );
}
