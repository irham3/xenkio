export interface SignatureImage {
    /** PNG data URL, cropped to the visible ink. */
    dataUrl: string;
    imageWidth: number;
    imageHeight: number;
}

const MAX_UPLOAD_SIDE = 1600;
const CROP_PADDING = 6;
const VISIBLE_ALPHA = 8;
// Pixels whose darkest channel is above WHITE_FROM fade out; above WHITE_TO they vanish.
const WHITE_FROM = 200;
const WHITE_TO = 240;

export function createCanvas(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Canvas is not available in this browser.');
    return { canvas, context };
}

/** Crops to the visible pixels. Returns null when nothing is visible (an empty signature). */
export function cropToInk(source: HTMLCanvasElement): SignatureImage | null {
    const context = source.getContext('2d');
    if (!context) return null;
    const { data } = context.getImageData(0, 0, source.width, source.height);
    let left = source.width;
    let top = source.height;
    let right = -1;
    let bottom = -1;

    for (let y = 0; y < source.height; y++) {
        for (let x = 0; x < source.width; x++) {
            if (data[(y * source.width + x) * 4 + 3] <= VISIBLE_ALPHA) continue;
            if (x < left) left = x;
            if (x > right) right = x;
            if (y < top) top = y;
            bottom = y;
        }
    }
    if (right < 0) return null;

    left = Math.max(0, left - CROP_PADDING);
    top = Math.max(0, top - CROP_PADDING);
    const width = Math.min(source.width, right + 1 + CROP_PADDING) - left;
    const height = Math.min(source.height, bottom + 1 + CROP_PADDING) - top;
    const { canvas, context: target } = createCanvas(width, height);
    target.drawImage(source, left, top, width, height, 0, 0, width, height);
    return { dataUrl: canvas.toDataURL('image/png'), imageWidth: width, imageHeight: height };
}

function clearWhite(context: CanvasRenderingContext2D, width: number, height: number) {
    const image = context.getImageData(0, 0, width, height);
    const { data } = image;
    for (let i = 0; i < data.length; i += 4) {
        const darkest = Math.min(data[i], data[i + 1], data[i + 2]);
        if (darkest <= WHITE_FROM) continue;
        data[i + 3] *= Math.max(0, (WHITE_TO - darkest) / (WHITE_TO - WHITE_FROM));
    }
    context.putImageData(image, 0, 0);
}

/** Turns an uploaded picture into a PNG signature, applying its EXIF orientation. */
export async function imageFileToSignature(file: File, removeWhite: boolean): Promise<SignatureImage | null> {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, MAX_UPLOAD_SIDE / Math.max(bitmap.width, bitmap.height));
    const { canvas, context } = createCanvas(
        Math.max(1, Math.round(bitmap.width * scale)),
        Math.max(1, Math.round(bitmap.height * scale)),
    );
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    if (removeWhite) clearWhite(context, canvas.width, canvas.height);
    return cropToInk(canvas);
}
