import {
    PageSizes,
    PDFDocument,
    PDFName,
    PDFPage,
    clip,
    degrees,
    endPath,
    popGraphicsState,
    pushGraphicsState,
    rectangle,
    scale,
} from 'pdf-lib';
import { PageSizeMode, PdfFile, StandardPageSize } from '../types';
import { appendPages, describeLoadError, loadPdfDocument } from './pdf-utils';

const TARGET_SIZES: Record<StandardPageSize, [number, number]> = {
    A4: PageSizes.A4,
    LETTER: PageSizes.Letter,
    LEGAL: PageSizes.Legal,
};

/**
 * Scales and centres the visible area of a page onto a portrait sheet, in place,
 * so annotations survive and the page rotation keeps applying.
 */
function fitPageToSize(page: PDFPage, [targetWidth, targetHeight]: [number, number]): void {
    const box = page.getCropBox();
    const left = Math.min(box.x, box.x + box.width);
    const bottom = Math.min(box.y, box.y + box.height);
    const width = Math.abs(box.width);
    const height = Math.abs(box.height);
    if (width === 0 || height === 0) return;

    const sideways = page.getRotation().angle % 180 !== 0;
    const sheetWidth = sideways ? targetHeight : targetWidth;
    const sheetHeight = sideways ? targetWidth : targetHeight;
    const factor = Math.min(sheetWidth / width, sheetHeight / height);

    const { context } = page.doc;
    // The clip keeps content hidden by the old crop box from showing in the new margins.
    const start = context.contentStream([
        pushGraphicsState(),
        scale(factor, factor),
        rectangle(left, bottom, width, height),
        clip(),
        endPath(),
    ]);
    const end = context.contentStream([popGraphicsState()]);
    page.node.normalize();
    page.node.wrapContentStreams(context.register(start), context.register(end));
    page.scaleAnnotations(factor, factor);

    const x = left * factor - (sheetWidth - width * factor) / 2;
    const y = bottom * factor - (sheetHeight - height * factor) / 2;
    page.setMediaBox(x, y, sheetWidth, sheetHeight);
    page.setCropBox(x, y, sheetWidth, sheetHeight);
    for (const name of ['BleedBox', 'TrimBox', 'ArtBox']) page.node.delete(PDFName.of(name));
}

export async function mergePdfFiles(
    files: PdfFile[],
    pageMode: PageSizeMode,
    standardSize: StandardPageSize,
): Promise<Uint8Array> {
    const merged = await PDFDocument.create();

    for (const { file, name, rotation } of files) {
        try {
            const source = await loadPdfDocument(await file.arrayBuffer());
            const pages = await appendPages(merged, source, source.getPageIndices());
            for (const page of pages) {
                const angle = (((page.getRotation().angle + rotation) % 360) + 360) % 360;
                page.setRotation(degrees(angle));
                if (pageMode === 'standard') fitPageToSize(page, TARGET_SIZES[standardSize]);
            }
            await new Promise((resolve) => setTimeout(resolve));
        } catch (error) {
            throw new Error(`Could not merge "${name}": ${describeLoadError(error)}.`, { cause: error });
        }
    }

    return merged.save();
}
