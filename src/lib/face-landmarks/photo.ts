import { context2d, createCanvas } from '@/lib/canvas-image';
import type { Face } from './landmarker';

export const MAX_PIXELS = 40_000_000;
/** The live preview is drawn at this longest side, so sliders stay smooth on large photos. */
export const PREVIEW_SIDE = 1600;

export const isImage = (file: File) =>
    file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);

export interface Photo {
    name: string;
    url: string;
    full: HTMLCanvasElement;
    preview: ImageData;
    /** Preview pixels per full-size pixel. */
    scale: number;
}

export async function openPhoto(file: File): Promise<Photo> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error('This file could not be opened as an image. Try a PNG, JPEG or WebP file.');
    }
    try {
        const { width, height } = bitmap;
        if (width * height > MAX_PIXELS) {
            throw new Error(`This picture is ${Math.round((width * height) / 1e6)} MP. Shrink it below 40 MP first.`);
        }
        const full = createCanvas(width, height);
        context2d(full).drawImage(bitmap, 0, 0);
        const scale = Math.min(1, PREVIEW_SIDE / Math.max(width, height));
        const small = createCanvas(Math.round(width * scale), Math.round(height * scale));
        const context = context2d(small);
        context.imageSmoothingQuality = 'high';
        context.drawImage(bitmap, 0, 0, small.width, small.height);
        const preview = context.getImageData(0, 0, small.width, small.height);
        return { name: file.name, url: URL.createObjectURL(file), full, preview, scale };
    } finally {
        bitmap.close();
    }
}

/** The face's points scaled, e.g. from full size to the preview. */
export const scalePoints = (face: Face, scale: number): Float32Array => face.points.map((value) => value * scale);

export const fullPixels = (photo: Photo): ImageData =>
    context2d(photo.full).getImageData(0, 0, photo.full.width, photo.full.height);

export function drawPixels(canvas: HTMLCanvasElement, pixels: ImageData) {
    canvas.width = pixels.width;
    canvas.height = pixels.height;
    context2d(canvas).putImageData(pixels, 0, 0);
}
