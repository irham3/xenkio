import { prefetchFiles } from '@/lib/prefetch';

/** The MuPDF worker and engine, served from this site (see scripts/vendor-workers.mjs). */
export async function prefetchRedactEngine(): Promise<void> {
    await prefetchFiles(
        ['worker.mjs', 'redact-core.mjs', 'mupdf.js', 'mupdf-wasm.js', 'mupdf-wasm.wasm'].map(
            (file) => `/vendor/mupdf/${file}`,
        ),
    );
}
