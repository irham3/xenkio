
import { PixelCrop } from 'react-image-crop';

export const TO_RADIANS = Math.PI / 180;

export async function canvasPreview(
    image: HTMLImageElement,
    canvas: HTMLCanvasElement,
    crop: PixelCrop,
    scale = 1,
    rotate = 0,
    pixelRatio = window.devicePixelRatio || 1,
    background?: string,
) {
    const ctx = canvas.getContext('2d');

    if (!ctx) {
        throw new Error('No 2d context');
    }

    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    // pixelRatio > 1 sharpens the on-screen preview; exports pass 1 to keep the natural size.
    canvas.width = Math.max(1, Math.floor(crop.width * scaleX * pixelRatio));
    canvas.height = Math.max(1, Math.floor(crop.height * scaleY * pixelRatio));

    if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.scale(pixelRatio, pixelRatio);
    ctx.imageSmoothingQuality = 'high';

    const cropX = crop.x * scaleX;
    const cropY = crop.y * scaleY;

    const rotateRads = rotate * TO_RADIANS;
    const centerX = image.naturalWidth / 2;
    const centerY = image.naturalHeight / 2;

    ctx.save();

    // 5) Move the crop origin to the canvas origin (0,0)
    ctx.translate(-cropX, -cropY);
    // 4) Move the origin to the center of the original position
    ctx.translate(centerX, centerY);
    // 3) Rotate around the origin
    ctx.rotate(rotateRads);
    // 2) Scale the image
    ctx.scale(scale, scale);
    // 1) Move the center of the image to the origin (0,0)
    ctx.translate(-centerX, -centerY);
    ctx.drawImage(
        image,
        0,
        0,
        image.naturalWidth,
        image.naturalHeight,
        0,
        0,
        image.naturalWidth,
        image.naturalHeight,
    );

    ctx.restore();
}

/**
 * Redraw the image turned by a quarter, so the crop frame swaps width and height with it.
 * A CSS or draw-time rotation would keep the old frame and cut the sides off.
 */
export async function rotateQuarter(image: HTMLImageElement, direction: 1 | -1): Promise<Blob> {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalHeight;
    canvas.height = image.naturalWidth;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No 2d context');

    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(direction * 90 * TO_RADIANS);
    ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);

    // PNG keeps the intermediate lossless; the download applies the real output format.
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
    if (!blob) throw new Error('Canvas is empty');
    return blob;
}

/**
 * Download the crop at the image's natural resolution in the given format
 */
export async function downloadCrop(
    image: HTMLImageElement,
    crop: PixelCrop,
    fileName: string,
    mimeType: string,
    scale = 1,
    rotate = 0,
    quality = 0.92
) {
    const canvas = document.createElement('canvas');
    // JPEG has no alpha: fill white so rotated corners do not turn black
    await canvasPreview(image, canvas, crop, scale, rotate, 1, mimeType === 'image/jpeg' ? '#ffffff' : undefined);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mimeType, quality));
    if (!blob) throw new Error('Canvas is empty');
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.download = fileName;
    anchor.href = url;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Center the crop on the new media dimensions
 */
export function centerAspectCrop(
    mediaWidth: number,
    mediaHeight: number,
    aspect: number,
) {
    return centerCrop(
        makeAspectCrop(
            {
                unit: '%',
                width: 90,
            },
            aspect,
            mediaWidth,
            mediaHeight,
        ),
        mediaWidth,
        mediaHeight,
    )
}

// Re-export required functions from library if needed, or implement simple versions if tree-shaking issue
import { centerCrop, makeAspectCrop } from 'react-image-crop';
