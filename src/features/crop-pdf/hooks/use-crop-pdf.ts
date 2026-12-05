import { useState, useCallback } from 'react';
import { EncryptedPDFError, PDFDocument } from 'pdf-lib';
import { getPdfjs } from '@/lib/pdf-worker';
import type { PageViewport } from 'pdfjs-dist';
import { PdfFile, CropRect } from '../types';
import { useLeaveGuard } from '@/lib/leave-guard';

const PASSWORD_MESSAGE = 'This PDF is password protected. Unlock it first, then crop it.';

function describeLoadError(error: unknown) {
    const isEncrypted =
        error instanceof EncryptedPDFError || (error instanceof Error && error.name === 'PasswordException');
    return new Error(isEncrypted ? PASSWORD_MESSAGE : 'This file could not be read as a PDF. It may be damaged.');
}

export function useCropPdf() {
    const [isProcessing, setIsProcessing] = useState(false);
    useLeaveGuard(isProcessing);

    const loadPdf = useCallback(async (file: File): Promise<PdfFile> => {
        const arrayBuffer = await file.arrayBuffer();
        const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
        // pdf.js takes ownership of the buffer, so it gets a copy.
        const loadingTask = pdfjs.getDocument({ data: arrayBuffer.slice(0) });

        try {
            const pdfDocument = await loadingTask.promise;
            // Fail now, not at download time, if pdf-lib cannot edit this file.
            await PDFDocument.load(arrayBuffer);
            const pageViews: PageViewport[] = [];
            for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber++) {
                const page = await pdfDocument.getPage(pageNumber);
                pageViews.push(page.getViewport({ scale: 1 }));
            }

            return {
                name: file.name,
                pageCount: pdfDocument.numPages,
                arrayBuffer,
                pdfDocument,
                pageViews,
                destroy: () => loadingTask.destroy(),
            };
        } catch (error) {
            await loadingTask.destroy();
            console.error(error);
            throw describeLoadError(error);
        }
    }, []);

    const cropPdf = useCallback(async (pdfFile: PdfFile, cropRects: Map<number, CropRect>): Promise<Blob> => {
        setIsProcessing(true);

        try {
            const pdfDoc = await PDFDocument.load(pdfFile.arrayBuffer);

            pdfDoc.getPages().forEach((page, index) => {
                const crop = cropRects.get(index);
                const view = pdfFile.pageViews[index];
                if (!crop || !view) return;

                // The viewport maps what was drawn on screen back to PDF space,
                // accounting for page rotation and a CropBox that does not start at 0,0.
                const [x1, y1]: number[] = view.convertToPdfPoint(crop.x, crop.y);
                const [x2, y2]: number[] = view.convertToPdfPoint(crop.x + crop.width, crop.y + crop.height);
                const box: [number, number, number, number] = [
                    Math.min(x1, x2),
                    Math.min(y1, y2),
                    Math.abs(x2 - x1),
                    Math.abs(y2 - y1),
                ];

                page.setMediaBox(...box);
                page.setCropBox(...box);
            });

            const pdfBytes = await pdfDoc.save();
            return new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
        } finally {
            setIsProcessing(false);
        }
    }, []);

    return {
        loadPdf,
        cropPdf,
        isProcessing,
    };
}
