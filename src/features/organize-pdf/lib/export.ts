import { PDFDocument, degrees } from 'pdf-lib';
import { appendPages, describeLoadError, loadPdfDocument } from '@/features/merge-pdf/lib/pdf-utils';
import { BoardPage, normalizeRotation } from './board';

export interface SourceFile {
    id: string;
    name: string;
    file: File;
}

const keyOf = (fileId: string, pageIndex: number) => `${fileId}:${pageIndex}`;

/**
 * Builds a PDF with the board's pages in board order. Page content is copied as is, never
 * rasterised. Pages are first gathered into one staging document, one pass per file, so
 * links between pages of the same file survive; the staging pages are then copied out in
 * board order, which may interleave files and repeat pages.
 */
export async function buildPdf(pages: BoardPage[], files: SourceFile[], signal?: AbortSignal): Promise<Uint8Array> {
    if (pages.length === 0) throw new Error('There are no pages to save.');
    const stage = await PDFDocument.create();
    const stageIndex = new Map<string, number>();

    for (const source of files) {
        const indices = [
            ...new Set(
                pages.flatMap((page) => (page.kind === 'page' && page.fileId === source.id ? [page.pageIndex] : [])),
            ),
        ];
        if (indices.length === 0) continue;
        signal?.throwIfAborted();
        let document: PDFDocument;
        try {
            document = await loadPdfDocument(await source.file.arrayBuffer());
        } catch (error) {
            throw new Error(`Could not read "${source.name}": ${describeLoadError(error)}.`, { cause: error });
        }
        const start = stage.getPageCount();
        await appendPages(stage, document, indices);
        indices.forEach((pageIndex, i) => stageIndex.set(keyOf(source.id, pageIndex), start + i));
    }

    for (const page of pages) {
        if (page.kind !== 'blank') continue;
        stageIndex.set(page.id, stage.getPageCount());
        stage.addPage([page.width, page.height]);
    }

    const order = pages.map((page) => {
        const index = stageIndex.get(page.kind === 'blank' ? page.id : keyOf(page.fileId, page.pageIndex));
        if (index === undefined) throw new Error('A page on the board belongs to a file that was removed.');
        return index;
    });

    signal?.throwIfAborted();
    const output = await PDFDocument.create();
    const copied = await appendPages(output, stage, order);
    copied.forEach((page, i) => {
        page.setRotation(degrees(normalizeRotation(page.getRotation().angle + pages[i].rotation)));
    });
    signal?.throwIfAborted();
    return output.save();
}
