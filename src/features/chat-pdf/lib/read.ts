import type { PDFDocumentProxy } from 'pdfjs-dist';
import { getPdfPage } from '@/lib/pdf-worker';

/** The text of every page, in page order. */
export async function readPages(document: PDFDocumentProxy, signal: AbortSignal): Promise<string[]> {
    const pages: string[] = [];
    for (let number = 1; number <= document.numPages; number++) {
        signal.throwIfAborted();
        const page = await getPdfPage(document, number);
        const { items } = await page.getTextContent();
        const text = items.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : '')).join('');
        // A word split over two lines is one word again.
        pages.push(text.replace(/(\p{L})-\n(\p{Ll})/gu, '$1$2'));
    }
    return pages;
}
