import { enhance, type Mode } from './enhance';
import { detectCorners, flatten, insetCorners, pageSize, type Point, type Quad } from './geometry';

/** Photos are read at up to this many pixels on their longer side, about 250 dpi for an A4 page. */
const PHOTO_SIDE = 3000;
const DETECT_SIDE = 400;
const A4_WIDTH = 595;

export interface ScanPage {
    id: string;
    file: File;
    url: string;
    width: number;
    height: number;
    corners: Quad;
    found: boolean;
}

async function canvasOf(file: File, side: number) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser cannot read the photo.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return { canvas, context };
}

const scaled = (corners: Quad, factor: number) =>
    corners.map((p: Point) => ({ x: p.x * factor, y: p.y * factor })) as Quad;

/** Reads a photo and looks for the page in it. Corners are in the pixels of the full-size copy. */
export async function openPage(file: File): Promise<ScanPage> {
    const full = await canvasOf(file, PHOTO_SIDE);
    const small = await canvasOf(file, DETECT_SIDE);
    const { width, height } = full.canvas;
    const found = detectCorners(small.context.getImageData(0, 0, small.canvas.width, small.canvas.height));
    return {
        id: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
        width,
        height,
        corners: found ? scaled(found, width / small.canvas.width) : insetCorners(width, height),
        found: Boolean(found),
    };
}

/** The flat, cleaned page as an image file: PNG for black and white, JPEG otherwise. */
export async function renderPage(page: ScanPage, mode: Mode, side = PHOTO_SIDE): Promise<Blob> {
    const factor = Math.min(1, side / Math.max(page.width, page.height));
    const source = await canvasOf(page.file, Math.round(Math.max(page.width, page.height) * factor));
    const photo = source.context.getImageData(0, 0, source.canvas.width, source.canvas.height);
    const corners = scaled(page.corners, factor);
    const size = pageSize(corners, side);
    const flat = flatten(photo, corners, size.width, size.height);
    enhance(flat, mode);
    const canvas = document.createElement('canvas');
    canvas.width = flat.width;
    canvas.height = flat.height;
    canvas
        .getContext('2d')
        ?.putImageData(new ImageData(new Uint8ClampedArray(flat.data), flat.width, flat.height), 0, 0);
    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('This page is too large for the browser.'))),
            mode === 'bw' ? 'image/png' : 'image/jpeg',
            0.85,
        ),
    );
}

/** One PDF page for each photo, A4 wide and as tall as the page's shape asks. */
export async function toPdf(pages: ScanPage[], mode: Mode): Promise<Blob> {
    const { PDFDocument } = await import('pdf-lib');
    const pdf = await PDFDocument.create();
    for (const page of pages) {
        const bytes = await (await renderPage(page, mode)).arrayBuffer();
        const image = await (mode === 'bw' ? pdf.embedPng(bytes) : pdf.embedJpg(bytes));
        const height = (A4_WIDTH * image.height) / image.width;
        pdf.addPage([A4_WIDTH, height]).drawImage(image, { x: 0, y: 0, width: A4_WIDTH, height });
    }
    return new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' });
}
