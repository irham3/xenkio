import type { PDFPageProxy } from 'pdfjs-dist';
import type { Worker } from 'tesseract.js';
import { degrees, PDFDocument } from 'pdf-lib';
import { loadPdfDocument } from '@/features/merge-pdf/lib/pdf-utils';
import { createOcrWorker } from '@/features/pdf-to-word/utils/ocr';
import { lacksText } from '@/features/redact-pdf/lib/ocr';
import { getPdfjs } from '@/lib/pdf-worker';
import { placement } from './placement';

/** 300 dots per inch, what Tesseract reads best. */
const SCALE = 300 / 72;
const MAX_CANVAS_PIXELS = 16_000_000;

export interface SearchableResult {
    bytes: Uint8Array;
    /** Pages that got a text layer. */
    read: number;
    /** Pages left alone because they already have text. */
    skipped: number;
    /** Read pages on which no text was found. */
    empty: number;
}

/** Stops waiting when cancelled; terminating a Tesseract worker leaves its jobs unsettled. */
function unlessAborted<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
    return new Promise((resolve, reject) => {
        const abort = () => reject(signal.reason);
        if (signal.aborted) return abort();
        signal.addEventListener('abort', abort, { once: true });
        work.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
    });
}

/** A one page PDF holding only the invisible, positioned text Tesseract reads on the page as shown. */
async function textOnlyPage(page: PDFPageProxy, worker: Worker, signal: AbortSignal) {
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(SCALE, Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height)));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    try {
        await page.render({ canvas, viewport }).promise;
        const { data } = await unlessAborted(
            worker.recognize(canvas, { pdfTextOnly: true }, { text: true, pdf: true }),
            signal,
        );
        if (!data.pdf) throw new Error('Tesseract returned no text layer');
        return data.text.trim() === '' ? null : new Uint8Array(data.pdf);
    } finally {
        canvas.width = 0;
        canvas.height = 0;
    }
}

async function overlay(target: PDFDocument, index: number, view: number[], rotate: number, text: Uint8Array) {
    const [layer] = await target.embedPdf(text);
    const { rotate: angle, ...box } = placement(view, rotate);
    target.getPage(index).drawPage(layer, { ...box, rotate: degrees(angle) });
}

/**
 * Adds an invisible text layer to every page that has none. The page itself is not re-encoded:
 * the text is laid over what is already there.
 */
export async function addTextLayer(
    data: ArrayBuffer,
    languages: string,
    signal: AbortSignal,
    onProgress: (done: number, total: number) => void,
): Promise<SearchableResult> {
    const target = await loadPdfDocument(data.slice(0), { updateMetadata: false });
    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    // pdf.js takes ownership of the buffer, so it gets its own copy.
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(data.slice(0)) });
    let worker: Worker | null = null;
    let read = 0;
    let skipped = 0;
    let empty = 0;
    try {
        const source = await loadingTask.promise;
        for (let index = 0; index < source.numPages; index++) {
            signal.throwIfAborted();
            onProgress(index, source.numPages);
            const page = await source.getPage(index + 1);
            if (await lacksText(page)) {
                if (!worker) {
                    worker = await createOcrWorker(languages);
                    // The rendered pages carry no resolution of their own.
                    await worker.setParameters({ user_defined_dpi: '300' });
                }
                signal.throwIfAborted();
                const text = await textOnlyPage(page, worker, signal);
                if (text) {
                    await overlay(target, index, page.view, page.rotate, text);
                    read++;
                } else {
                    empty++;
                }
            } else {
                skipped++;
            }
            page.cleanup();
        }
        return { bytes: read > 0 ? await target.save() : new Uint8Array(), read, skipped, empty };
    } finally {
        await worker?.terminate();
        await loadingTask.destroy();
    }
}
