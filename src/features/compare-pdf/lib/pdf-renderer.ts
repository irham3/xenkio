import { getPdfjs } from '@/lib/pdf-worker';
import { PdfInfo, RenderedPage } from '../types';

// Safari refuses canvases above this area.
const MAX_CANVAS_PIXELS = 16_777_216;

function describeLoadError(error: unknown) {
    const isEncrypted = error instanceof Error && error.name === 'PasswordException';
    return new Error(
        isEncrypted
            ? 'This PDF is password protected. Unlock it first, then compare it.'
            : 'This file could not be read as a PDF. It may be damaged.',
    );
}

export async function loadPdfInfo(file: File): Promise<PdfInfo> {
    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() });
    try {
        const document = await loadingTask.promise;
        // pdf.js 5.4 shares one page count between all open documents, so getPage fails
        // once a shorter file is loaded. Take every page now, while the count is this file's.
        const pages = await Promise.all(
            Array.from({ length: document.numPages }, (_, index) => document.getPage(index + 1)),
        );
        return {
            pages,
            numPages: document.numPages,
            name: file.name,
            size: file.size,
            destroy: () => loadingTask.destroy(),
        };
    } catch (error) {
        await loadingTask.destroy();
        console.error(error);
        throw describeLoadError(error);
    }
}

/** Resolves to null when the document has no page with that number. */
export async function renderPdfPage(
    pdf: PdfInfo,
    pageNumber: number,
    scale: number,
    signal: AbortSignal,
): Promise<RenderedPage | null> {
    if (pageNumber > pdf.numPages) return null;
    const page = pdf.pages[pageNumber - 1];
    signal.throwIfAborted();
    const base = page.getViewport({ scale: 1 });
    const maxScale = Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height));
    const viewport = page.getViewport({ scale: Math.min(scale, maxScale) });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));

    // pdf.js paints an opaque white page, so overlay opacity behaves predictably.
    const task = page.render({ canvas, viewport });
    const cancel = () => task.cancel();
    signal.addEventListener('abort', cancel, { once: true });
    try {
        await task.promise;
    } finally {
        signal.removeEventListener('abort', cancel);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create canvas context');
    const { width, height } = canvas;
    const imageData = ctx.getImageData(0, 0, width, height);
    canvas.width = 0;

    return { imageData, width, height };
}
