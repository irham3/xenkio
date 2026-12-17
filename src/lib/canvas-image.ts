import { encodeMozjpegPixels } from '@/features/image-compressor/lib/mozjpeg';

export type OutputFormat = 'image/png' | 'image/webp' | 'image/jpeg';

export const TOO_LARGE =
    'This picture is too large for the memory this browser gives a page. Try a computer, or a smaller copy.';

const EXTENSIONS: Record<OutputFormat, string> = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg' };

export const isMemoryError = (problem: unknown) =>
    problem instanceof RangeError || (problem instanceof Error && /memory|allocat/i.test(problem.message));

export function context2d(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error(TOO_LARGE);
    return context;
}

/** A canvas of this size, or an error: past a browser's limit it stays blank without complaining. */
export function createCanvas(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = context2d(canvas);
    context.fillRect(width - 1, height - 1, 1, 1);
    if (context.getImageData(width - 1, height - 1, 1, 1).data[3] !== 255) throw new Error(TOO_LARGE);
    context.clearRect(width - 1, height - 1, 1, 1);
    return canvas;
}

/** Encodes a canvas as a file named after the original, e.g. `photo-erased.png`. */
export async function exportCanvas(
    canvas: HTMLCanvasElement,
    originalName: string,
    suffix: string,
    format: OutputFormat,
    quality: number,
): Promise<{ blob: Blob; name: string }> {
    const name = `${originalName.replace(/\.[^/.]+$/, '') || 'image'}-${suffix}.${EXTENSIONS[format]}`;
    const { width, height } = canvas;
    if (format === 'image/jpeg') {
        // JPEG has no transparency: see-through pixels are laid on white, as other tools here do.
        const flat = createCanvas(width, height);
        const context = context2d(flat);
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
        context.drawImage(canvas, 0, 0);
        const { data } = context.getImageData(0, 0, width, height);
        const bytes = await encodeMozjpegPixels(data.buffer, width, height, quality);
        return { blob: new Blob([bytes], { type: format }), name };
    }
    const encoded = await new Promise<Blob | null>((done) => canvas.toBlob(done, format, quality));
    if (encoded?.type !== format) {
        throw new Error(encoded ? 'This browser cannot save that format. Choose PNG or JPEG.' : TOO_LARGE);
    }
    return { blob: encoded, name };
}
