import { useState, useCallback } from 'react';
import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '@/lib/pdf-worker';
import { computePlacement, MAX_PDF_FILE_SIZE_BYTES } from '../lib/normalize-utils';
import type { NormalizeOptions, PageDimensions, PdfFile } from '../types';

export function useNormalizePdf() {
    const [isProcessing, setIsProcessing] = useState(false);

    const loadPdf = useCallback(async (file: File): Promise<PdfFile> => {
        if (file.size > MAX_PDF_FILE_SIZE_BYTES) {
            throw new Error('PDF file exceeds the 150 MB browser processing limit.');
        }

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
    }, []);

    const destroyPdf = useCallback((pdfFile: PdfFile | null) => {
        if (pdfFile?.pdfDocument && typeof pdfFile.pdfDocument.destroy === 'function') {
            pdfFile.pdfDocument.destroy().catch(() => {});
        }
    }, []);

    const normalizePdf = useCallback(async (pdfFile: PdfFile, options: NormalizeOptions): Promise<Blob> => {
        setIsProcessing(true);

        try {
            const srcDoc = await PDFDocument.load(pdfFile.arrayBuffer);
            const dstDoc = await PDFDocument.create();

            const srcPages = srcDoc.getPages();
            const embeddedPages = await dstDoc.embedPages(srcPages);
            const { width: targetWidth, height: targetHeight } = options.targetSize;

            for (let i = 0; i < embeddedPages.length; i++) {
                const embeddedPage = embeddedPages[i];
                const { width: srcWidth, height: srcHeight } = srcPages[i].getSize();

                const newPage = dstDoc.addPage([targetWidth, targetHeight]);
                const placement = computePlacement(srcWidth, srcHeight, targetWidth, targetHeight, options.mode);

                newPage.drawPage(embeddedPage, {
                    x: placement.x,
                    y: placement.y,
                    width: placement.width,
                    height: placement.height,
                });
            }

            const pdfBytes = await dstDoc.save();
            return new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
        } finally {
            setIsProcessing(false);
        }
    }, []);

    return {
        loadPdf,
        destroyPdf,
        normalizePdf,
        isProcessing,
    };
}
