import { enginePath } from '@/lib/engine-path';
/**
 * Centralized pdfjs worker setup.
 * Uses a local copy of the worker from /public instead of fetching from unpkg.com,
 * enabling full offline support for all PDF tools.
 *
 * Uses dynamic import to avoid SSR issues (DOMMatrix is browser-only).
 */

type PdfjsModule = typeof import('pdfjs-dist');
type PdfSource = Parameters<PdfjsModule['getDocument']>[0];

// Fonts a PDF may use without embedding them, served from this site (see scripts/vendor-workers.mjs).
const STANDARD_FONTS_URL = enginePath('/vendor/pdfjs/standard_fonts/');

function toParameters(source: PdfSource) {
    if (typeof source === 'string' || source instanceof URL) return { url: source };
    if (source instanceof ArrayBuffer || ArrayBuffer.isView(source)) return { data: source };
    return source;
}

let pdfjsPromise: Promise<PdfjsModule> | null = null;

/**
 * Lazily initializes pdfjs-dist with the local worker and fonts.
 * Safe to call multiple times — only initializes once.
 * Must be awaited before using the returned module.
 */
export function getPdfjs(): Promise<PdfjsModule> {
    pdfjsPromise ??= import('pdfjs-dist').then((lib) => {
        lib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const getDocument: PdfjsModule['getDocument'] = (source) =>
            lib.getDocument({ standardFontDataUrl: STANDARD_FONTS_URL, ...toParameters(source) });
        return { ...lib, getDocument };
    });
    return pdfjsPromise;
}

/**
 * Gets a page when several documents are open at once. pdf.js 5.4 keeps a single page count
 * for every document (`PagesMapper` is a static singleton set by the last document opened),
 * so without this the pages of an earlier, longer document past that count are refused.
 */
export async function getPdfPage(
    document: import('pdfjs-dist').PDFDocumentProxy,
    pageNumber: number,
): Promise<import('pdfjs-dist').PDFPageProxy> {
    const { PagesMapper } = await getPdfjs();
    PagesMapper.instance.pagesNumber = document.numPages;
    return document.getPage(pageNumber);
}
