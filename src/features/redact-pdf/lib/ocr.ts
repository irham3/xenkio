import type { PDFPageProxy } from 'pdfjs-dist';
import type { Worker } from 'tesseract.js';
import type { OcrWord } from './text-index';

const MAX_CANVAS_PIXELS = 16_000_000;

/** True when the page has no text a search could find, as in a scan. */
export async function lacksText(page: PDFPageProxy): Promise<boolean> {
    const { items } = await page.getTextContent();
    return !items.some((item) => 'str' in item && item.str.trim() !== '');
}

/** Reads a page with Tesseract and returns its words line by line, in view-space points. */
export async function readWords(page: PDFPageProxy, worker: Worker): Promise<OcrWord[][]> {
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(2.5, Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height)));
    const viewport = page.getViewport({ scale });
    // The viewport includes /UserUnit, view space does not.
    const factor = scale * page.userUnit;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    try {
        await page.render({ canvas, viewport }).promise;
        const { data } = await worker.recognize(canvas, {}, { blocks: true });
        const lines = (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines));
        return lines.map((line) =>
            line.words
                .filter((word) => word.text.trim() !== '')
                .map((word) => ({
                    text: word.text.trim(),
                    rect: {
                        x: word.bbox.x0 / factor,
                        y: word.bbox.y0 / factor,
                        width: (word.bbox.x1 - word.bbox.x0) / factor,
                        height: (word.bbox.y1 - word.bbox.y0) / factor,
                    },
                })),
        );
    } finally {
        canvas.width = 0;
        canvas.height = 0;
    }
}
