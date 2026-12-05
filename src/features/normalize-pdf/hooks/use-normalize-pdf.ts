import { useState, useCallback } from 'react';
import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '@/lib/pdf-worker';
import { PdfFile, PageDimensions, NormalizeOptions } from '../types';

export function useNormalizePdf() {
    const [isProcessing, setIsProcessing] = useState(false);

    const loadPdf = useCallback(async (file: File): Promise<PdfFile> => {
        const arrayBuffer = await file.arrayBuffer();

        // Load with pdf-lib for manipulation
        const pdfDoc = await PDFDocument.load(arrayBuffer);

        // Load with pdf.js for rendering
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
            arrayBuffer,
            pdfDocument: pdfjsDoc,
        };
    }, []);

    const getPageDimensions = useCallback(async (pdfFile: PdfFile): Promise<PageDimensions[]> => {
        const pdfDoc = await PDFDocument.load(pdfFile.arrayBuffer);
        const pages = pdfDoc.getPages();

        return pages.map((page) => {
            const { width, height } = page.getSize();
            return { width, height };
        });
    }, []);

    const normalizePdf = useCallback(async (
        pdfFile: PdfFile,
        options: NormalizeOptions
    ): Promise<Blob> => {
        setIsProcessing(true);

        try {
            const srcDoc = await PDFDocument.load(pdfFile.arrayBuffer);
            const dstDoc = await PDFDocument.create();
            
            const srcPages = await dstDoc.copyPages(srcDoc, srcDoc.getPageIndices());
            const { width: targetWidth, height: targetHeight } = options.targetSize;

            for (let i = 0; i < srcPages.length; i++) {
                const srcPage = srcPages[i];
                const { width: srcWidth, height: srcHeight } = srcPage.getSize();
                
                // Create a new page with the target size
                const newPage = dstDoc.addPage([targetWidth, targetHeight]);
                
                // Embed the original page
                const embeddedPage = await dstDoc.embedPage(srcPage);
                
                let drawWidth = srcWidth;
                let drawHeight = srcHeight;
                let x = 0;
                let y = 0;

                if (options.mode === 'fit') {
                    const scale = Math.min(targetWidth / srcWidth, targetHeight / srcHeight);
                    drawWidth = srcWidth * scale;
                    drawHeight = srcHeight * scale;
                    x = (targetWidth - drawWidth) / 2;
                    y = (targetHeight - drawHeight) / 2;
                } else if (options.mode === 'fill') {
                    const scale = Math.max(targetWidth / srcWidth, targetHeight / srcHeight);
                    drawWidth = srcWidth * scale;
                    drawHeight = srcHeight * scale;
                    x = (targetWidth - drawWidth) / 2;
                    y = (targetHeight - drawHeight) / 2;
                } else if (options.mode === 'stretch') {
                    drawWidth = targetWidth;
                    drawHeight = targetHeight;
                    x = 0;
                    y = 0;
                } else if (options.mode === 'center') {
                    drawWidth = srcWidth;
                    drawHeight = srcHeight;
                    x = (targetWidth - drawWidth) / 2;
                    y = (targetHeight - drawHeight) / 2;
                }

                newPage.drawPage(embeddedPage, {
                    x,
                    y,
                    width: drawWidth,
                    height: drawHeight,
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
        getPageDimensions,
        normalizePdf,
        isProcessing,
    };
}
