import type { PDFDocumentProxy } from 'pdfjs-dist';
import { assembleRedacted, type FlatPage } from './assemble';
import { toPixels, viewSize, type Rect } from './geometry';

/** Some browsers refuse larger canvases (Safari on iOS stops at about 16.7 million pixels). */
const MAX_PIXELS = 16_000_000;

export interface RedactOptions {
    dpi: number;
    color: string;
}

export interface RedactOutcome {
    bytes: Uint8Array;
    /** One-based numbers of the pages turned into pictures. */
    flattened: number[];
    /** Pages drawn below the chosen resolution because they are very large. */
    reduced: number[];
}

const toBlob = (canvas: HTMLCanvasElement) =>
    new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('The page could not be encoded'))),
            'image/jpeg',
            0.92,
        ),
    );

async function flatten(pdf: PDFDocumentProxy, index: number, boxes: Rect[], options: RedactOptions) {
    const page = await pdf.getPage(index + 1);
    const size = viewSize(page.view, page.rotate);
    const wanted = options.dpi / 72;
    const scale = Math.min(wanted, Math.sqrt(MAX_PIXELS / (size.width * size.height)));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    try {
        // pdf.js paints a white page first, so the JPEG has no transparent areas to go black.
        await page.render({ canvas, viewport }).promise;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('This browser cannot draw the page');
        context.fillStyle = options.color;
        for (const box of boxes) {
            const px = toPixels(box, scale, canvas);
            context.fillRect(px.x, px.y, px.width, px.height);
        }
        const image = new Uint8Array(await (await toBlob(canvas)).arrayBuffer());
        const flat: FlatPage = { image, format: 'jpg', width: size.width, height: size.height };
        return { flat, reduced: scale < wanted - 1e-6 };
    } finally {
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
    }
}

/**
 * Draws every page that has a box as a picture with the boxes filled in, then builds the new
 * file. Pages without a box are copied untouched. `onProgress` gets pages done and pages to do.
 */
export async function redactPdf(
    source: Uint8Array,
    pdf: PDFDocumentProxy,
    boxesByPage: Map<number, Rect[]>,
    options: RedactOptions,
    signal: AbortSignal,
    onProgress: (done: number, total: number) => void,
): Promise<RedactOutcome> {
    const flat: (FlatPage | null)[] = Array.from({ length: pdf.numPages }, () => null);
    const targets = [...boxesByPage.entries()].filter(([, boxes]) => boxes.length > 0).sort((a, b) => a[0] - b[0]);
    const reduced: number[] = [];
    onProgress(0, targets.length + 1);
    for (const [done, [index, boxes]] of targets.entries()) {
        signal.throwIfAborted();
        const result = await flatten(pdf, index, boxes, options);
        flat[index] = result.flat;
        if (result.reduced) reduced.push(index + 1);
        onProgress(done + 1, targets.length + 1);
    }
    signal.throwIfAborted();
    const bytes = await assembleRedacted(source, flat);
    onProgress(targets.length + 1, targets.length + 1);
    return { bytes, flattened: targets.map(([index]) => index + 1), reduced };
}
