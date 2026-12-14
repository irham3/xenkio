import { getPdfjs, getPdfPage } from '@/lib/pdf-worker';
import { ConversionOptions, ConversionResult } from '../types';
import { parsePageRange } from './page-range';

// Safari refuses canvases above this area, and returns an empty image instead of failing.
const MAX_CANVAS_PIXELS = 16_777_216;

function describeLoadError(error: unknown) {
    const name = error instanceof Error ? error.name : '';
    if (name === 'PasswordException')
        return new Error('This PDF is password protected. Unlock it first, then convert it.');
    if (name === 'InvalidPDFException') return new Error('This file could not be read as a PDF. It may be damaged.');
    return error;
}

export async function convertPdfToImages(
    file: File,
    options: ConversionOptions,
    onProgress: (progress: number) => void,
    signal: AbortSignal,
): Promise<ConversionResult> {
    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() });

    try {
        const pdf = await loadingTask.promise.catch((error: unknown) => {
            throw describeLoadError(error);
        });
        const pageNumbers = parsePageRange(options.pageRange, pdf.numPages);
        const digits = String(pdf.numPages).length;
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        const pages: ConversionResult['pages'] = [];
        let reducedPages = 0;

        for (const [index, pageNumber] of pageNumbers.entries()) {
            signal.throwIfAborted();
            const page = await getPdfPage(pdf, pageNumber);
            const base = page.getViewport({ scale: 1 });
            const maxScale = Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height));
            if (options.scale > maxScale) reducedPages++;
            const viewport = page.getViewport({ scale: Math.min(options.scale, maxScale) });

            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.floor(viewport.width));
            canvas.height = Math.max(1, Math.floor(viewport.height));
            await page.render({ canvas, viewport }).promise;

            const blob = await new Promise<Blob | null>((resolve) => {
                canvas.toBlob(resolve, options.format === 'png' ? 'image/png' : 'image/jpeg', options.quality);
            });
            canvas.width = 0; // releases the pixel buffer right away
            page.cleanup();
            if (!blob) throw new Error(`Failed to generate an image for page ${pageNumber}. Try a lower resolution.`);
            signal.throwIfAborted();

            const fileName = `${baseName}-page-${String(pageNumber).padStart(digits, '0')}.${options.format}`;
            pages.push({ name: fileName, blob });
            onProgress(Math.round(((index + 1) / pageNumbers.length) * 100));
        }

        return { pages, zipFileName: `${baseName}-images.zip`, pageCount: pageNumbers.length, reducedPages };
    } finally {
        await loadingTask.destroy();
    }
}
