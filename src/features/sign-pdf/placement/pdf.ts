import { PDFDocument, degrees, type PDFImage } from 'pdf-lib';
import { saveAs } from 'file-saver';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { getPdfjs } from '@/lib/pdf-worker';
import { boxToPdf, type PageInfo, type PlacedBox } from './geometry';

export const MAX_PDF_SIZE = 20 * 1024 * 1024; // 20MB

export interface LoadedPdf {
    file: File;
    doc: PDFDocumentProxy;
    pages: PageInfo[];
    close: () => void;
}

export interface Placement {
    pageIndex: number;
    box: PlacedBox;
    /** PNG data URL */
    image: string;
    opacity?: number;
}

/** An error whose message can be shown to the user as is. */
export class PdfError extends Error {}

const LOCKED_MESSAGE = 'This PDF is password-protected or encrypted. Remove the protection first, then try again.';
const DAMAGED_MESSAGE = 'This file could not be read. It may be damaged or not a PDF.';

export async function openPdf(file: File): Promise<LoadedPdf> {
    if (file.size > MAX_PDF_SIZE) throw new PdfError('File size exceeds 20MB limit.');

    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    const bytes = await file.arrayBuffer();
    // Fail now, not at download time, if pdf-lib cannot rewrite this file. This runs before
    // pdf.js opens it: pdf.js 5.4 shares one page count between documents, so a rejected file
    // would otherwise break the pages of the one still on screen.
    const writable = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }).catch(
        (cause: unknown) => {
            throw new PdfError(DAMAGED_MESSAGE, { cause });
        },
    );
    if (writable.isEncrypted) throw new PdfError(LOCKED_MESSAGE);

    // pdf.js transfers the buffer it is given to its worker, so hand it a copy.
    const task = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) });

    try {
        const doc = await task.promise;
        if (writable.getPageCount() !== doc.numPages) throw new PdfError(DAMAGED_MESSAGE);

        const pages: PageInfo[] = [];
        for (let i = 1; i <= doc.numPages; i++) {
            const { width, height, transform } = (await doc.getPage(i)).getViewport({ scale: 1 });
            pages.push({ width, height, transform });
        }

        return { file, doc, pages, close: () => void task.destroy() };
    } catch (error) {
        void task.destroy();
        if (error instanceof PdfError) throw error;
        const locked = error instanceof Error && error.name === 'PasswordException';
        throw new PdfError(locked ? LOCKED_MESSAGE : DAMAGED_MESSAGE, { cause: error });
    }
}

export async function embedPlacements(pdf: LoadedPdf, placements: Placement[]): Promise<Uint8Array> {
    const output = await PDFDocument.load(await pdf.file.arrayBuffer());
    const pages = output.getPages();

    // Identical images (a stamp copied to every page) are stored once.
    const images = new Map<string, Promise<PDFImage>>();

    for (const { pageIndex, box, image, opacity = 1 } of placements) {
        const embedded = images.get(image) ?? output.embedPng(image);
        images.set(image, embedded);
        const { rotate, ...rect } = boxToPdf(pdf.pages[pageIndex], box);
        pages[pageIndex].drawImage(await embedded, { ...rect, rotate: degrees(rotate), opacity });
    }

    return output.save();
}

export function downloadPdf(bytes: Uint8Array, name: string) {
    saveAs(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), name);
}
