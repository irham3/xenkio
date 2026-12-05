import {
    EncryptedPDFError,
    LoadOptions,
    PDFArray,
    PDFDict,
    PDFDocument,
    PDFName,
    PDFNull,
    PDFPage,
    PDFRef,
} from 'pdf-lib';

export class EncryptedFileError extends Error {
    constructor() {
        super('This PDF is encrypted. Remove its password or restrictions first, then try again.');
    }
}

export async function loadPdfDocument(data: ArrayBuffer, options: LoadOptions = {}): Promise<PDFDocument> {
    try {
        return await PDFDocument.load(data, options);
    } catch (error) {
        // The library's decryption drops objects stored in encrypted object streams, so it is not used.
        throw error instanceof EncryptedPDFError ? new EncryptedFileError() : error;
    }
}

export function describeLoadError(error: unknown): string {
    return error instanceof EncryptedFileError ? 'password protected or restricted' : 'damaged or not a PDF';
}

interface InternalLink {
    pagePosition: number;
    annotationIndex: number;
    destination: PDFArray;
    target: PDFRef;
}

function destinationOf(annotation: PDFDict): PDFArray | undefined {
    const direct = annotation.lookup(PDFName.of('Dest'));
    if (direct instanceof PDFArray) return direct;
    const action = annotation.lookup(PDFName.of('A'));
    if (!(action instanceof PDFDict)) return undefined;
    const actionDestination = action.lookup(PDFName.of('D'));
    return actionDestination instanceof PDFArray ? actionDestination : undefined;
}

const withoutPageBackReferences = new WeakSet<PDFDocument>();

/**
 * Drops the optional page back-reference from every annotation. Form fields link widgets
 * across pages, so one left on an unselected page would still pull that page into the copy.
 */
function removePageBackReferences(source: PDFDocument): void {
    if (withoutPageBackReferences.has(source)) return;
    for (const page of source.getPages()) {
        const annotations = page.node.Annots();
        for (let i = 0; annotations && i < annotations.size(); i++) {
            const annotation = annotations.lookup(i);
            if (annotation instanceof PDFDict) annotation.delete(PDFName.of('P'));
        }
    }
    withoutPageBackReferences.add(source);
}

/**
 * Appends pages of `source` to `target`.
 * pdf-lib deep copies whatever a link points at, so an in-document link would drag the
 * linked page (even an unselected one) into the output and still not work. Targets are
 * detached before copying and re-pointed at the new pages afterwards.
 */
export async function appendPages(target: PDFDocument, source: PDFDocument, indices: number[]): Promise<PDFPage[]> {
    removePageBackReferences(source);
    const sourcePages = source.getPages();
    const sourceRefs = new Set(sourcePages.map((page) => page.ref));
    const links: InternalLink[] = [];
    const detached = new Set<PDFArray>();

    indices.forEach((sourceIndex, pagePosition) => {
        const annotations = sourcePages[sourceIndex].node.Annots();
        for (let i = 0; annotations && i < annotations.size(); i++) {
            const annotation = annotations.lookup(i);
            if (!(annotation instanceof PDFDict)) continue;
            const destination = destinationOf(annotation);
            if (!destination || destination.size() === 0 || detached.has(destination)) continue;
            const pageRef = destination.get(0);
            if (!(pageRef instanceof PDFRef) || !sourceRefs.has(pageRef)) continue;
            links.push({ pagePosition, annotationIndex: i, destination, target: pageRef });
            detached.add(destination);
            destination.set(0, PDFNull);
        }
    });

    try {
        const pages = await target.copyPages(source, indices);
        pages.forEach((page) => target.addPage(page));
        for (const link of links) {
            const annotation = pages[link.pagePosition].node.Annots()?.lookup(link.annotationIndex);
            const targetPosition = indices.findIndex((index) => sourcePages[index].ref === link.target);
            if (annotation instanceof PDFDict && targetPosition >= 0) {
                destinationOf(annotation)?.set(0, pages[targetPosition].ref);
            }
        }
        return pages;
    } finally {
        links.forEach((link) => link.destination.set(0, link.target));
    }
}

export function downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    // Revoking synchronously can cancel the download in some browsers.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function pdfBlob(bytes: Uint8Array): Blob {
    return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
}

export function formatSize(bytes: number): string {
    if (bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${parseFloat((bytes / 1024 ** exponent).toFixed(1))} ${units[exponent]}`;
}
