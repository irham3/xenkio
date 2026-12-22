import { PageSizes, PDFDocument, PDFImage, degrees } from 'pdf-lib';
import { ConversionOptions, ImageFile, MarginSize, StandardPageSize } from '../types';
import { readJpegOrientation } from './jpeg-orientation';
import { placeOrientedImage, turnOrientation } from './layout';

const SHEET_SIZES: Record<StandardPageSize, [number, number]> = {
    A4: PageSizes.A4,
    LETTER: PageSizes.Letter,
    LEGAL: PageSizes.Legal,
};
const MARGINS: Record<MarginSize, number> = { none: 0, small: 20, large: 48 };
// Largest page side the PDF format allows in common viewers (200 inches).
const MAX_PAGE_SIDE = 14400;
// Browser canvas limits.
const MAX_CANVAS_SIDE = 16384;
const MAX_CANVAS_PIXELS = 100_000_000;

interface EmbeddedImage {
    image: PDFImage;
    orientation: number;
}

function isTransparent(context: CanvasRenderingContext2D, width: number, height: number): boolean {
    const { data } = context.getImageData(0, 0, width, height);
    for (let i = 3; i < data.length; i += 4) {
        if (data[i] < 255) return true;
    }
    return false;
}

/** Decodes any browser-readable image (upright, first frame) and embeds it as PNG or JPEG. */
async function embedViaCanvas(pdf: PDFDocument, file: File): Promise<EmbeddedImage> {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const canvas = document.createElement('canvas');
    try {
        const fit = Math.min(
            1,
            MAX_CANVAS_SIDE / Math.max(bitmap.width, bitmap.height),
            Math.sqrt(MAX_CANVAS_PIXELS / (bitmap.width * bitmap.height)),
        );
        canvas.width = Math.max(1, Math.floor(bitmap.width * fit));
        canvas.height = Math.max(1, Math.floor(bitmap.height * fit));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is not available');
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

        // Photos in lossy formats stay JPEG; anything transparent or lossless stays PNG.
        const asJpeg = file.type === 'image/webp' && !isTransparent(context, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, asJpeg ? 'image/jpeg' : 'image/png', 0.92),
        );
        if (!blob) throw new Error('Image is too large to convert');
        const bytes = await blob.arrayBuffer();
        return { image: await (asJpeg ? pdf.embedJpg(bytes) : pdf.embedPng(bytes)), orientation: 1 };
    } finally {
        bitmap.close();
        canvas.width = 0;
        canvas.height = 0;
    }
}

/** Embeds JPEG and PNG bytes untouched, judged by content rather than file extension. */
async function embedImage(pdf: PDFDocument, file: File): Promise<EmbeddedImage> {
    const bytes = new Uint8Array(await file.arrayBuffer());
    try {
        if (bytes[0] === 0xff && bytes[1] === 0xd8) {
            return { image: await pdf.embedJpg(bytes), orientation: readJpegOrientation(bytes) };
        }
        if (bytes[0] === 0x89 && bytes[1] === 0x50) {
            return { image: await pdf.embedPng(bytes), orientation: 1 };
        }
    } catch (error) {
        console.warn(`Direct embedding of ${file.name} failed, re-encoding:`, error);
    }
    return embedViaCanvas(pdf, file);
}

function addImagePage(pdf: PDFDocument, { image, orientation }: EmbeddedImage, options: ConversionOptions): void {
    const sideways = orientation >= 5;
    const imageWidth = sideways ? image.height : image.width;
    const imageHeight = sideways ? image.width : image.height;

    let pageWidth: number;
    let pageHeight: number;
    let margin = 0;
    if (options.pageMode === 'original') {
        const fit = Math.min(1, MAX_PAGE_SIDE / Math.max(imageWidth, imageHeight));
        pageWidth = imageWidth * fit;
        pageHeight = imageHeight * fit;
    } else {
        const [short, long] = SHEET_SIZES[options.standardSize];
        const landscape =
            options.orientation === 'auto' ? imageWidth > imageHeight : options.orientation === 'landscape';
        pageWidth = landscape ? long : short;
        pageHeight = landscape ? short : long;
        margin = MARGINS[options.margin];
    }

    const scale = Math.min((pageWidth - margin * 2) / imageWidth, (pageHeight - margin * 2) / imageHeight);
    const width = imageWidth * scale;
    const height = imageHeight * scale;
    const { angle, ...placement } = placeOrientedImage(orientation, {
        x: (pageWidth - width) / 2,
        y: (pageHeight - height) / 2,
        width,
        height,
    });
    pdf.addPage([pageWidth, pageHeight]).drawImage(image, { ...placement, rotate: degrees(angle) });
}

export async function createPdfFromImages(images: ImageFile[], options: ConversionOptions): Promise<Uint8Array> {
    const pdf = await PDFDocument.create();
    for (const { file, name, rotation } of images) {
        try {
            const { image, orientation } = await embedImage(pdf, file);
            addImagePage(pdf, { image, orientation: turnOrientation(orientation, rotation) }, options);
        } catch (error) {
            throw new Error(`Could not convert "${name}". The file may be damaged.`, { cause: error });
        }
    }
    return pdf.save();
}
