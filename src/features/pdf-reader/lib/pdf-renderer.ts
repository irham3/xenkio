import type { PDFDocumentProxy } from 'pdfjs-dist';
import { getPdfjs } from '@/lib/pdf-worker';

export const DEFAULT_ZOOM = 1.2;

const blobUrls = new WeakMap<PDFDocumentProxy, string>();

/** Opens the file from a blob URL, so pdf.js reads pages as it needs them and the whole file never sits in memory. */
export async function loadPdf(file: File): Promise<PDFDocumentProxy> {
    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    const url = URL.createObjectURL(file);
    const loadingTask = pdfjs.getDocument({ url });
    try {
        const doc = await loadingTask.promise;
        blobUrls.set(doc, url);
        return doc;
    } catch (err) {
        await loadingTask.destroy();
        URL.revokeObjectURL(url);
        if (err instanceof Error && err.name === 'PasswordException') {
            throw new Error('This PDF is password-protected. Remove the password and open it again.');
        }
        if (err instanceof Error && err.name === 'InvalidPDFException') {
            throw new Error('This file is damaged or is not a PDF.');
        }
        throw err;
    }
}

export async function destroyPdf(doc: PDFDocumentProxy): Promise<void> {
    await doc.destroy();
    const url = blobUrls.get(doc);
    if (url) URL.revokeObjectURL(url);
}
