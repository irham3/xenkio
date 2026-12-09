import {
    decodePDFRawStream,
    PDFArray,
    PDFDict,
    PDFDocument,
    PDFHexString,
    PDFName,
    PDFRawStream,
    PDFString,
    type PDFObject,
} from 'pdf-lib';
import { getPdfjs } from '@/lib/pdf-worker';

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

/** Text strings inside a dictionary or array, which are not part of any stream. */
function collectStrings(object: PDFObject, out: string[]): void {
    if (object instanceof PDFString || object instanceof PDFHexString) out.push(object.decodeText());
    else if (object instanceof PDFArray) object.asArray().forEach((item) => collectStrings(item, out));
    else if (object instanceof PDFDict) object.values().forEach((value) => collectStrings(value, out));
}

/** Every string and stream in the file, as text. Pictures are skipped. */
export function rawStrings(doc: PDFDocument): string[] {
    const out: string[] = [];
    for (const [, object] of doc.context.enumerateIndirectObjects()) {
        if (!(object instanceof PDFRawStream)) {
            collectStrings(object, out);
            continue;
        }
        collectStrings(object.dict, out);
        try {
            out.push(latin1.decode(decodePDFRawStream(object).decode()));
        } catch {
            // JPEG and other picture filters cannot be decoded here and hold no text.
        }
    }
    return out;
}

/** True when the document has no info dictionary entries and no XMP stream. */
export function hasNoMetadata(doc: PDFDocument): boolean {
    const info = doc.context.lookup(doc.context.trailerInfo.Info);
    const infoEmpty = !(info instanceof PDFDict) || info.keys().length === 0;
    return infoEmpty && !doc.catalog.has(PDFName.of('Metadata'));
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
