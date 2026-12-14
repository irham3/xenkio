import type { PDFDocumentProxy } from 'pdfjs-dist';
import { getPdfjs, getPdfPage } from '@/lib/pdf-worker';

export interface OpenPdf {
    document: PDFDocumentProxy;
    close: () => Promise<void>;
}

export async function openPdf(file: Blob): Promise<OpenPdf> {
    const pdfjs = await getPdfjs();
    const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
    try {
        return { document: await task.promise, close: () => task.destroy() };
    } catch (error) {
        await task.destroy();
        throw error;
    }
}

/** Draws one page at the given CSS width, sharp on high-density screens. */
export async function renderPdfPage(
    document: PDFDocumentProxy,
    pageNumber: number,
    { width, rotation = 0 }: { width: number; rotation?: number },
    signal: AbortSignal,
): Promise<HTMLCanvasElement> {
    const page = await getPdfPage(document, pageNumber);
    signal.throwIfAborted();
    const density = Math.min(window.devicePixelRatio || 1, 2);
    // The viewport rotation replaces the page's own, so add the two.
    const angle = (page.rotate + rotation) % 360;
    const base = page.getViewport({ scale: 1, rotation: angle });
    const viewport = page.getViewport({ scale: (width * density) / base.width, rotation: angle });
    const canvas = window.document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const task = page.render({ canvas, viewport });
    const cancel = () => task.cancel();
    signal.addEventListener('abort', cancel, { once: true });
    try {
        await task.promise;
    } finally {
        signal.removeEventListener('abort', cancel);
    }
    return canvas;
}

// Opening a PDF reads all of it into memory, too much to spend on a thumbnail past this size.
const MAX_THUMBNAIL_BYTES = 200 * 1024 ** 2;

let lastThumbnail: Promise<unknown> = Promise.resolve();

/** Draws the first page of a file. One file at a time, so a big batch does not open every PDF at once. */
export function queueThumbnail(
    file: Blob,
    width: number,
    signal: AbortSignal,
): Promise<{ canvas: HTMLCanvasElement; pageCount: number }> {
    const thumbnail = lastThumbnail.then(async () => {
        signal.throwIfAborted();
        if (file.size > MAX_THUMBNAIL_BYTES) throw new Error('This PDF is too large for a thumbnail.');
        const pdf = await openPdf(file);
        try {
            const canvas = await renderPdfPage(pdf.document, 1, { width }, signal);
            return { canvas, pageCount: pdf.document.numPages };
        } finally {
            await pdf.close();
        }
    });
    lastThumbnail = thumbnail.catch(() => undefined);
    return thumbnail;
}
