import { PDFDocument } from 'pdf-lib';
import { computePlacement } from './normalize-utils';
import type { NormalizeOptions } from '../types';

const PAGES_PER_YIELD = 10;

/** Lets the browser paint and handle clicks between batches of pages. */
const yieldToBrowser = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function loadSource(bytes: ArrayBuffer): Promise<PDFDocument> {
    try {
        return await PDFDocument.load(bytes);
    } catch (error) {
        const message = error instanceof Error ? error.message.toLowerCase() : '';
        if (message.includes('encrypt') || message.includes('password')) {
            throw new Error('This PDF is password-protected. Please unlock it first.');
        }
        throw new Error('Could not read this PDF file. It may be corrupted.');
    }
}

/** Redraws every page of a PDF on pages of one size. */
export async function normalizePdfFile(
    file: File,
    { targetSize, mode }: NormalizeOptions,
    signal: AbortSignal,
    onProgress: (percent: number) => void,
): Promise<Blob> {
    const source = await loadSource(await file.arrayBuffer());
    const output = await PDFDocument.create();
    const pages = source.getPages();
    // One call, so fonts and images shared between pages are copied once.
    const embeddedPages = await output.embedPages(pages);

    for (const [index, page] of pages.entries()) {
        signal.throwIfAborted();
        const embedded = embeddedPages[index];
        const { width, height } = page.getSize();
        const placement = computePlacement(width, height, targetSize.width, targetSize.height, mode);
        output.addPage([targetSize.width, targetSize.height]).drawPage(embedded, placement);
        onProgress(Math.round(((index + 1) / pages.length) * 100));
        if (index % PAGES_PER_YIELD === PAGES_PER_YIELD - 1) await yieldToBrowser();
    }

    signal.throwIfAborted();
    const bytes = await output.save();
    return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}
