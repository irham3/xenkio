import { getPdfjs } from '@/lib/pdf-worker';
import { loadPdfDocument } from '@/features/merge-pdf/lib/pdf-utils';
import { OrganizeFile } from '../types';

/** A, B ... Z, then A2, B2 ... so every opened file gets a short, distinct label. */
export function fileLabel(index: number): string {
    const round = Math.floor(index / 26);
    return String.fromCharCode(65 + (index % 26)) + (round > 0 ? String(round + 1) : '');
}

type UnlabelledFile = Omit<OrganizeFile, 'label'>;

/**
 * Labels new files to follow the ones already in the list. Done as they are added, not as they are
 * read, so that two batches loading at once cannot take the same letters.
 */
export function labelFiles(listed: number, files: UnlabelledFile[]): OrganizeFile[] {
    return files.map((file, index) => ({ ...file, label: fileLabel(listed + index) }));
}

/**
 * Reads a PDF the same way Merge and Split PDF do (encrypted files are refused with the
 * shared message), records each page's visible size, and opens a pdf.js copy for drawing.
 */
export async function openPdf(file: File): Promise<UnlabelledFile> {
    const document = await loadPdfDocument(await file.arrayBuffer(), { updateMetadata: false });
    const pageSizes = document.getPages().map((page) => {
        const box = page.getCropBox();
        const width = Math.abs(box.width);
        const height = Math.abs(box.height);
        return page.getRotation().angle % 180 === 0 ? { width, height } : { width: height, height: width };
    });
    if (pageSizes.length === 0) throw new Error('PDF has no pages');

    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    // pdf.js takes ownership of the buffer, so it gets its own read.
    const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() });
    let preview: OrganizeFile['preview'];
    try {
        preview = { document: await loadingTask.promise, loadingTask };
    } catch (error) {
        console.warn('PDF preview unavailable:', error);
        await loadingTask.destroy();
    }

    return { id: crypto.randomUUID(), name: file.name, file, size: file.size, pageSizes, preview };
}
