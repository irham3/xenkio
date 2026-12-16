import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { getPdfjs, getPdfPage } from '@/lib/pdf-worker';
import type { PageText, TextItem } from './tables';

/** The upright text of a page, placed as the page is shown (rotation applied). */
async function pageText(page: PDFPageProxy, number: number): Promise<PageText> {
    const { Util } = await getPdfjs();
    const view = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const items: TextItem[] = [];
    for (const item of content.items) {
        if (!('str' in item) || item.str.trim() === '') continue;
        const [a, b, c, d, x, y] = Util.transform(view.transform, item.transform);
        if (Math.abs(b) > 0.01 * Math.abs(a) || a < 0) continue;
        items.push({ text: item.str, x, y, width: item.width, height: Math.hypot(c, d) });
    }
    return { number, width: view.width, height: view.height, items };
}

export async function openDocument(file: File): Promise<PDFDocumentProxy> {
    const { getDocument } = await getPdfjs();
    return getDocument({ data: await file.arrayBuffer() }).promise;
}

export async function readPages(document: PDFDocumentProxy, signal: AbortSignal): Promise<PageText[]> {
    const pages: PageText[] = [];
    for (let number = 1; number <= document.numPages; number++) {
        signal.throwIfAborted();
        pages.push(await pageText(await getPdfPage(document, number), number));
    }
    return pages;
}
