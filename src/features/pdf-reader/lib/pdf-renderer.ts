import type { PDFDocumentProxy } from 'pdfjs-dist';
import { getPdfjs } from '@/lib/pdf-worker';

export const DEFAULT_ZOOM = 1.2;

export async function loadPdf(file: File): Promise<PDFDocumentProxy> {
    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() });
    try {
        return await loadingTask.promise;
    } catch (err) {
        await loadingTask.destroy();
        if (err instanceof Error && err.name === 'PasswordException') {
            throw new Error('This PDF is password-protected. Remove the password and open it again.');
        }
        if (err instanceof Error && err.name === 'InvalidPDFException') {
            throw new Error('This file is damaged or is not a PDF.');
        }
        throw err;
    }
}
