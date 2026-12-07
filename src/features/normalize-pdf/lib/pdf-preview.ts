import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '@/lib/pdf-worker';
import type { PageDimensions, PdfFile } from '../types';

/** Reads page sizes and opens the file in pdf.js so the first file can be previewed. */
export async function loadPdfPreview(file: File): Promise<PdfFile> {
    const arrayBuffer = await file.arrayBuffer();

    let pdfDoc: PDFDocument;
    try {
        pdfDoc = await PDFDocument.load(arrayBuffer);
    } catch (error) {
        const message = error instanceof Error ? error.message.toLowerCase() : '';
        if (message.includes('encrypt') || message.includes('password')) {
            throw new Error('This PDF is password-protected. Please unlock it first.');
        }
        throw new Error('Could not read this PDF file. It may be corrupted.');
    }

    const pageDimensions: PageDimensions[] = pdfDoc.getPages().map((page) => {
        const { width, height } = page.getSize();
        return { width, height };
    });

    let pdfjsDoc;
    try {
        const pdfjsLib = await getPdfjs();
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer.slice(0) });
        pdfjsDoc = await loadingTask.promise;
    } catch (error) {
        console.warn('Failed to load PDF preview:', error);
    }

    return {
        file,
        name: file.name,
        size: file.size,
        pageCount: pdfDoc.getPageCount(),
        pageDimensions,
        arrayBuffer,
        pdfDocument: pdfjsDoc,
    };
}

export function destroyPdfPreview(pdfFile: PdfFile | null) {
    if (pdfFile?.pdfDocument && typeof pdfFile.pdfDocument.destroy === 'function') {
        pdfFile.pdfDocument.destroy().catch(() => {});
    }
}
