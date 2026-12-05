import { useCallback, useState } from 'react';
import { getPdfjs } from '@/lib/pdf-worker';
import { loadPdfDocument } from '@/features/merge-pdf/lib/pdf-utils';
import { splitDocument } from '../lib/split';
import { PdfFile, PdfPreview, SplitOptions, SplitPart } from '../types';
import { useLeaveGuard } from '@/lib/leave-guard';

async function loadPreview(data: ArrayBuffer): Promise<PdfPreview | undefined> {
    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    const loadingTask = pdfjs.getDocument({ data });
    try {
        return { document: await loadingTask.promise, loadingTask };
    } catch (error) {
        console.warn('PDF preview unavailable:', error);
        await loadingTask.destroy();
        return undefined;
    }
}

export function useSplitPdf() {
    const [isProcessing, setIsProcessing] = useState(false);
    useLeaveGuard(isProcessing);
    const [progress, setProgress] = useState(0);

    const loadPdf = useCallback(async (file: File): Promise<PdfFile> => {
        const pdf = await loadPdfDocument(await file.arrayBuffer());
        const pageCount = pdf.getPageCount();
        if (pageCount === 0) throw new Error('PDF has no pages');

        return {
            id: crypto.randomUUID(),
            file,
            name: file.name,
            size: file.size,
            pageCount,
            // pdf.js takes ownership of the buffer, so it gets its own read.
            preview: await loadPreview(await file.arrayBuffer()),
        };
    }, []);

    const splitPdf = async (pdfFile: PdfFile, options: SplitOptions): Promise<SplitPart[]> => {
        setIsProcessing(true);
        setProgress(0);

        try {
            const source = await loadPdfDocument(await pdfFile.file.arrayBuffer());
            return await splitDocument(source, options, setProgress);
        } finally {
            setIsProcessing(false);
        }
    };

    return {
        loadPdf,
        splitPdf,
        isProcessing,
        progress,
    };
}
