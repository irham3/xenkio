import { PDFDict, PDFDocument, PDFName } from 'pdf-lib';

/** A page drawn as a picture with its redactions burned in. */
export interface FlatPage {
    image: Uint8Array;
    format: 'jpg' | 'png';
    /** Page size as shown, in points. */
    width: number;
    height: number;
}

/** Page-level entries that can carry text or history from the original file. */
const PAGE_EXTRAS = ['Metadata', 'PieceInfo', 'LastModified'];

/**
 * Builds a new PDF from `source`: each page with an entry in `flat` becomes that picture and
 * nothing else, every other page is copied as it is. The new file starts empty, so the original
 * title, author, XMP metadata, outline, attachments and scripts are not carried over.
 */
export async function assembleRedacted(source: Uint8Array, flat: (FlatPage | null)[]): Promise<Uint8Array> {
    const original = await PDFDocument.load(source);
    const out = await PDFDocument.create({ updateMetadata: false });

    const kept = flat.flatMap((page, index) => (page ? [] : [index]));
    const copies = await out.copyPages(original, kept);

    for (const page of flat) {
        if (!page) {
            const copy = copies.shift();
            if (!copy) throw new Error('Page count changed while building the file');
            PAGE_EXTRAS.forEach((key) => copy.node.delete(PDFName.of(key)));
            out.addPage(copy);
            continue;
        }
        const image = page.format === 'jpg' ? await out.embedJpg(page.image) : await out.embedPng(page.image);
        const target = out.addPage([page.width, page.height]);
        target.drawImage(image, { x: 0, y: 0, width: page.width, height: page.height });
    }

    return out.save({ useObjectStreams: true, updateFieldAppearances: false });
}

/** True when the document has no info dictionary entries and no XMP stream. */
export function hasNoMetadata(doc: PDFDocument): boolean {
    const info = doc.context.lookup(doc.context.trailerInfo.Info);
    const infoEmpty = !(info instanceof PDFDict) || info.keys().length === 0;
    return infoEmpty && !doc.catalog.has(PDFName.of('Metadata'));
}
