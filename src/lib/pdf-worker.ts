/**
 * Centralized pdfjs worker setup.
 * Uses a local copy of the worker from /public instead of fetching from unpkg.com,
 * enabling full offline support for all PDF tools.
 *
 * Uses dynamic import to avoid SSR issues (DOMMatrix is browser-only).
 */

type PdfjsModule = typeof import('pdfjs-dist');

let pdfjsPromise: Promise<PdfjsModule> | null = null;

/**
 * Lazily initializes pdfjs-dist with the local worker.
 * Safe to call multiple times — only initializes once.
 * Must be awaited before using the returned module.
 */
export function getPdfjs(): Promise<PdfjsModule> {
    pdfjsPromise ??= import('pdfjs-dist').then((lib) => {
        lib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        return lib;
    });
    return pdfjsPromise;
}
