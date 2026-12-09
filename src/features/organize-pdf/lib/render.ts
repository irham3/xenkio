import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { getPdfPage } from '@/lib/pdf-worker';

/**
 * Draws one page (with its own rotation) onto a new canvas `width` pixels wide.
 * Aborting cancels the pdf.js render task.
 */
export async function renderPage(
    document: PDFDocumentProxy,
    pageIndex: number,
    width: number,
    signal: AbortSignal,
    options: CanvasRenderingContext2DSettings = {},
): Promise<HTMLCanvasElement> {
    signal.throwIfAborted();
    const page = await getPdfPage(document, pageIndex + 1);
    signal.throwIfAborted();
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: width / base.width });
    const canvas = window.document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const context = canvas.getContext('2d', options);
    if (!context) throw new Error('Canvas is not available.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const task: RenderTask = page.render({ canvas, canvasContext: context, viewport });
    const cancel = () => task.cancel();
    signal.addEventListener('abort', cancel, { once: true });
    try {
        await task.promise;
    } finally {
        signal.removeEventListener('abort', cancel);
        page.cleanup();
    }
    return canvas;
}

export function canvasToUrl(canvas: HTMLCanvasElement): Promise<string> {
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                canvas.width = 0;
                canvas.height = 0;
                if (blob) resolve(URL.createObjectURL(blob));
                else reject(new Error('Could not encode the thumbnail.'));
            },
            'image/jpeg',
            0.82,
        );
    });
}
