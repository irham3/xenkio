import JSZip from 'jszip';
import { getPdfjs } from '@/lib/pdf-worker';
import { ConversionOptions, ConversionResult, PagePreview } from '../types';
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
    const images: PagePreview[] = [];

    try {
        const pdf = await loadingTask.promise.catch((error: unknown) => {
            throw describeLoadError(error);
        });
        const pageNumbers = parsePageRange(options.pageRange, pdf.numPages);
        const digits = String(pdf.numPages).length;
        const zip = new JSZip();
        let reducedPages = 0;

        for (const [index, pageNumber] of pageNumbers.entries()) {
            signal.throwIfAborted();
            const page = await pdf.getPage(pageNumber);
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
            const { width, height } = canvas;
            canvas.width = 0; // releases the pixel buffer right away
            page.cleanup();
            if (!blob) throw new Error(`Failed to generate an image for page ${pageNumber}. Try a lower resolution.`);
            signal.throwIfAborted();

            const fileName = `page-${String(pageNumber).padStart(digits, '0')}.${options.format}`;
            images.push({ pageNumber, width, height, imageUrl: URL.createObjectURL(blob), blob, fileName });
            zip.file(fileName, blob);
            onProgress(Math.round(((index + 1) / pageNumbers.length) * 100));
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        signal.throwIfAborted();
        const baseName = file.name.replace(/\.[^/.]+$/, '');

        return { images, zipBlob, zipFileName: `${baseName}-images.zip`, reducedPages };
    } catch (error) {
        images.forEach((image) => URL.revokeObjectURL(image.imageUrl));
        throw error;
    } finally {
        await loadingTask.destroy();
    }
}
