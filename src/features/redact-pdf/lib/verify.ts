import { decodePDFRawStream, PDFDocument, PDFRawStream } from 'pdf-lib';
import { getPdfjs } from '@/lib/pdf-worker';
import { hasNoMetadata } from './assemble';

export interface Leftover {
    term: string;
    /** One-based pages whose text still contains the term. */
    pages: number[];
    /** Found in the file's raw data, outside the page text. */
    inRawData: boolean;
}

export interface Verification {
    /** How many distinct terms were checked. */
    checked: number;
    leftovers: Leftover[];
    metadataRemoved: boolean;
}

/** Lower case with all white space removed, so a term split differently by the reader still matches. */
export const squash = (text: string) => text.toLowerCase().replace(/\s+/g, '');

/** The terms that can still be read in `pageTexts` (one string per page) or in `raw`. */
export function findLeftovers(terms: string[], pageTexts: string[], raw: string[]): Leftover[] {
    const pages = pageTexts.map(squash);
    const rawSquashed = raw.map(squash);
    const leftovers: Leftover[] = [];
    for (const term of new Set(terms.map((t) => t.trim()).filter(Boolean))) {
        const needle = squash(term);
        const found = pages.flatMap((text, index) => (text.includes(needle) ? [index + 1] : []));
        const inRawData = rawSquashed.some((text) => text.includes(needle));
        if (found.length > 0 || inRawData) leftovers.push({ term, pages: found, inRawData });
    }
    return leftovers;
}

const latin1 = new TextDecoder('latin1');

/** Every stream in the file, decoded where pdf-lib can, as Latin-1 text. Pictures are skipped. */
function rawStrings(doc: PDFDocument): string[] {
    const out: string[] = [];
    for (const [, object] of doc.context.enumerateIndirectObjects()) {
        if (!(object instanceof PDFRawStream)) continue;
        try {
            out.push(latin1.decode(decodePDFRawStream(object).decode()));
        } catch {
            // JPEG and other picture filters cannot be decoded here and hold no text.
        }
    }
    return out;
}

/**
 * Opens the finished file again and looks for each redacted term in the text of every page,
 * in annotation text and in the decoded streams.
 */
export async function verifyOutput(bytes: Uint8Array, terms: string[]): Promise<Verification> {
    const pdfjs = await getPdfjs();
    const task = pdfjs.getDocument({ data: bytes.slice() });
    try {
        const pdf = await task.promise;
        const pageTexts: string[] = [];
        for (let number = 1; number <= pdf.numPages; number++) {
            const page = await pdf.getPage(number);
            const content = await page.getTextContent();
            const annotations: { contentsObj?: { str?: string }; fieldValue?: unknown }[] = await page.getAnnotations();
            const notes = annotations.map((a) => `${a.contentsObj?.str ?? ''} ${String(a.fieldValue ?? '')}`);
            pageTexts.push([...content.items.map((item) => ('str' in item ? item.str : '')), ...notes].join(' '));
            page.cleanup();
        }
        const doc = await PDFDocument.load(bytes, { updateMetadata: false });
        const unique = [...new Set(terms.map((t) => t.trim()).filter(Boolean))];
        return {
            checked: unique.length,
            leftovers: findLeftovers(unique, pageTexts, rawStrings(doc)),
            metadataRemoved: hasNoMetadata(doc),
        };
    } finally {
        await task.destroy();
    }
}
