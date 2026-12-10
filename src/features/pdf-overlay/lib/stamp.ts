import type { PDFDocument, PDFPage } from 'pdf-lib';
import { EncryptedFileError, loadPdfDocument } from '@/features/merge-pdf/lib/pdf-utils';
import { drawMarks, viewOf, type Layer, type Mark } from './draw';
import type { PageView } from './geometry';

export interface PageContext {
    /** 0-based index of the page in its original document. */
    index: number;
    /** Pages in the original document. */
    pageCount: number;
    view: PageView;
    page: PDFPage;
}

export interface Stamper {
    layer: Layer;
    marksFor: (context: PageContext) => Mark[];
    /** Document-wide changes made once after every page is stamped, such as page labels. */
    finish?: (doc: PDFDocument) => void;
    /** How far this file moves a count that continues into the next file of a batch, such as Bates numbers. */
    carry?: (pageCount: number) => number;
}

/**
 * Embeds what the marks need (fonts, images) into `doc`, then says what to draw on each page.
 * `offset` is the count carried over from the files before this one in a batch.
 */
export type PrepareStamper = (doc: PDFDocument, fileName: string, offset: number) => Promise<Stamper>;

export const ENCRYPTED_MESSAGE =
    'This PDF is password-protected or restricted. Remove the protection with Protect / Unlock PDF, then add it again.';
const DAMAGED_MESSAGE =
    'This file could not be read. It may be damaged or not a PDF. Open it in a PDF viewer, save a copy, then try again.';

export function describeStampError(error: unknown): string {
    if (error instanceof EncryptedFileError) return ENCRYPTED_MESSAGE;
    if (error instanceof Error && error.name === 'AbortError') return 'Cancelled.';
    return DAMAGED_MESSAGE;
}

function abortError() {
    return new DOMException('Cancelled', 'AbortError');
}

/** Lets the page paint and a Cancel click land between pages. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export interface StampResult {
    blob: Blob;
    pageCount: number;
    stampedPages: number;
    /** What this file adds to a count that continues into the next file. */
    carry: number;
}

/** Draws the stamper's marks on one page; `index` and `pageCount` describe the page's original document. */
export function stampPage(doc: PDFDocument, page: PDFPage, stamper: Stamper, index: number, pageCount: number) {
    const marks = stamper.marksFor({ index, pageCount, view: viewOf(page), page });
    drawMarks(doc, page, marks, stamper.layer);
    return marks.length > 0;
}

export async function stampFile(
    file: File,
    prepare: PrepareStamper,
    offset: number,
    signal: AbortSignal,
    report: (percent: number) => void,
): Promise<StampResult> {
    const doc = await loadPdfDocument(await file.arrayBuffer(), { updateMetadata: false });
    if (signal.aborted) throw abortError();
    const stamper = await prepare(doc, file.name, offset);
    const pages = doc.getPages();
    if (pages.length === 0) throw new Error('The PDF has no pages.');
    let stampedPages = 0;
    for (let i = 0; i < pages.length; i++) {
        if (stampPage(doc, pages[i], stamper, i, pages.length)) stampedPages++;
        if (i % 20 === 19) {
            report(((i + 1) / pages.length) * 80);
            await breathe();
            if (signal.aborted) throw abortError();
        }
    }
    stamper.finish?.(doc);
    report(85);
    const bytes = await doc.save();
    if (signal.aborted) throw abortError();
    report(100);
    return {
        blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        pageCount: pages.length,
        stampedPages,
        carry: stamper.carry?.(pages.length) ?? 0,
    };
}
