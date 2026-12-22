import {
    EncryptedPDFError,
    LoadOptions,
    PDFArray,
    PDFDict,
    PDFDocument,
    PDFHexString,
    PDFName,
    PDFNull,
    PDFObject,
    PDFPage,
    PDFRef,
    PDFString,
    degrees,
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
    return error instanceof EncryptedFileError
        ? 'password protected or restricted, remove that with Protect / Unlock PDF first'
        : 'damaged or not a PDF';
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

const MAX_NAME_TREE_DEPTH = 32;

function destinationName(value: PDFObject | undefined): string | undefined {
    if (value instanceof PDFString || value instanceof PDFHexString || value instanceof PDFName) {
        return value.decodeText();
    }
    return undefined;
}

/** A named destination's value is either the page array itself or a dictionary holding it in /D. */
function explicitDestination(document: PDFDocument, value: PDFObject | undefined): PDFArray | undefined {
    const resolved = value instanceof PDFRef ? document.context.lookup(value) : value;
    if (resolved instanceof PDFArray) return resolved;
    if (resolved instanceof PDFDict) return resolved.lookupMaybe(PDFName.of('D'), PDFArray);
    return undefined;
}

const namedDestinationCache = new WeakMap<PDFDocument, Map<string, PDFArray>>();

/** Every named destination of a document, from both the old /Dests dictionary and the /Names tree. */
export function namedDestinations(document: PDFDocument): Map<string, PDFArray> {
    const cached = namedDestinationCache.get(document);
    if (cached) return cached;
    const names = new Map<string, PDFArray>();
    const catalog = document.catalog;

    const legacy = catalog.lookupMaybe(PDFName.of('Dests'), PDFDict);
    legacy?.entries().forEach(([key, value]) => {
        const destination = explicitDestination(document, value);
        if (destination) names.set(key.decodeText(), destination);
    });

    const visited = new Set<PDFDict>();
    const walk = (node: PDFDict | undefined, depth: number) => {
        if (!node || visited.has(node) || depth > MAX_NAME_TREE_DEPTH) return;
        visited.add(node);
        const pairs = node.lookupMaybe(PDFName.of('Names'), PDFArray);
        for (let i = 0; pairs && i + 1 < pairs.size(); i += 2) {
            const name = destinationName(pairs.lookup(i));
            const destination = explicitDestination(document, pairs.get(i + 1));
            if (name !== undefined && destination) names.set(name, destination);
        }
        const kids = node.lookupMaybe(PDFName.of('Kids'), PDFArray);
        for (let i = 0; kids && i < kids.size(); i++) walk(kids.lookupMaybe(i, PDFDict), depth + 1);
    };
    walk(catalog.lookupMaybe(PDFName.of('Names'), PDFDict)?.lookupMaybe(PDFName.of('Dests'), PDFDict), 0);

    namedDestinationCache.set(document, names);
    return names;
}

/** Resolves a /Dest value, named or explicit, to its page array. */
export function resolveDestination(document: PDFDocument, value: PDFObject | undefined): PDFArray | undefined {
    const name = destinationName(value instanceof PDFRef ? document.context.lookup(value) : value);
    if (name !== undefined) return namedDestinations(document).get(name);
    return explicitDestination(document, value);
}

/**
 * Replaces a link's named destination with a copy of the page array it names. The name tree
 * is not copied with the pages, so a named link would otherwise lead nowhere.
 */
function makeDestinationExplicit(document: PDFDocument, annotation: PDFDict): void {
    const action = annotation.lookup(PDFName.of('A'));
    const [holder, key] =
        action instanceof PDFDict && annotation.get(PDFName.of('Dest')) === undefined
            ? [action, PDFName.of('D')]
            : [annotation, PDFName.of('Dest')];
    const value = holder.get(key);
    if (destinationName(value instanceof PDFRef ? document.context.lookup(value) : value) === undefined) return;
    const destination = resolveDestination(document, value);
    if (destination) holder.set(key, document.context.obj(destination.asArray()));
}

const preparedSources = new WeakSet<PDFDocument>();

/**
 * Readies every annotation for copying. The optional page back-reference is dropped: form
 * fields link widgets across pages, so one left on an unselected page would still pull that
 * page into the copy. Named link destinations become explicit page arrays.
 */
function prepareSource(source: PDFDocument): void {
    if (preparedSources.has(source)) return;
    for (const page of source.getPages()) {
        const annotations = page.node.Annots();
        for (let i = 0; annotations && i < annotations.size(); i++) {
            const annotation = annotations.lookup(i);
            if (!(annotation instanceof PDFDict)) continue;
            annotation.delete(PDFName.of('P'));
            makeDestinationExplicit(source, annotation);
        }
    }
    preparedSources.add(source);
}

/** Turns a page clockwise by `rotation` degrees, on top of the rotation it already has. */
export function turnPage(page: PDFPage, rotation: number): void {
    page.setRotation(degrees((((page.getRotation().angle + rotation) % 360) + 360) % 360));
}

/**
 * Appends pages of `source` to `target`.
 * pdf-lib deep copies whatever a link points at, so an in-document link would drag the
 * linked page (even an unselected one) into the output and still not work. Targets are
 * detached before copying and re-pointed at the new pages afterwards.
 */
export async function appendPages(target: PDFDocument, source: PDFDocument, indices: number[]): Promise<PDFPage[]> {
    prepareSource(source);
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
        const deadLinks: InternalLink[] = [];
        for (const link of links) {
            const annotation = pages[link.pagePosition].node.Annots()?.lookup(link.annotationIndex);
            const targetPosition = indices.findIndex((index) => sourcePages[index].ref === link.target);
            if (!(annotation instanceof PDFDict)) continue;
            if (targetPosition >= 0) destinationOf(annotation)?.set(0, pages[targetPosition].ref);
            else deadLinks.push(link);
        }
        // A link to a page that was left out would lead nowhere; drop it, last first so indices hold.
        deadLinks
            .sort((a, b) => b.annotationIndex - a.annotationIndex)
            .forEach((link) => pages[link.pagePosition].node.Annots()?.remove(link.annotationIndex));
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
