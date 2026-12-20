import type { AnonymizationMode, ApplyMode, DetectedFace } from '../types';
import { sampleSize } from './sample-size';

export interface FaceRegion {
    x: number;
    y: number;
    width: number;
    height: number;
}

export function selectedRegions(faces: DetectedFace[], applyTo: ApplyMode): FaceRegion[] {
    return faces
        .filter((face) => applyTo === 'all' || face.selected)
        .map(({ topLeft, bottomRight }) => ({
            x: topLeft[0],
            y: topLeft[1],
            width: bottomRight[0] - topLeft[0],
            height: bottomRight[1] - topLeft[1],
        }))
        .filter(({ width, height }) => width > 0 && height > 0);
}

/**
 * Apply anonymization to the given face regions on the provided canvas context.
 * The image is drawn at (0,0) with the given dimensions, and each face region
 * (in source pixels) is anonymized using either blur or pixelate.
 */
export function applyAnonymization(
    ctx: CanvasRenderingContext2D,
    image: CanvasImageSource,
    source: { width: number; height: number },
    faces: FaceRegion[],
    mode: AnonymizationMode,
    intensity: number,
    canvasWidth: number,
    canvasHeight: number,
): number {
    // Clear and draw the full image
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.drawImage(image, 0, 0, canvasWidth, canvasHeight);

    if (faces.length === 0) return 0;

    const scaleX = canvasWidth / source.width;
    const scaleY = canvasHeight / source.height;

    const regions = faces
        .map((face) => {
            // Region in source pixels
            const sx = Math.max(0, face.x);
            const sy = Math.max(0, face.y);
            const sw = Math.min(face.width, source.width - sx);
            const sh = Math.min(face.height, source.height - sy);

            if (sw <= 0 || sh <= 0) return null;

            // Destination region in canvas pixels
            const dx = sx * scaleX;
            const dy = sy * scaleY;
            const dw = sw * scaleX;
            const dh = sh * scaleY;

            return { sx, sy, sw, sh, dx, dy, dw, dh };
        })
        .filter((region): region is NonNullable<typeof region> => region !== null);

    let covered = 0;

    for (const { sx, sy, sw, sh, dx, dy, dw, dh } of regions) {
        if (dw <= 0 || dh <= 0) continue;

        // Shrink the face to a handful of samples, then stretch them back over it.
        const sample = sampleSize(sw, sh, mode, intensity);
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = sample.width;
        tempCanvas.height = sample.height;
        const tempCtx = tempCanvas.getContext('2d');
        if (!tempCtx) continue;

        tempCtx.imageSmoothingQuality = 'high';
        tempCtx.drawImage(image, sx, sy, sw, sh, 0, 0, sample.width, sample.height);

        ctx.save();
        ctx.imageSmoothingEnabled = mode === 'blur';
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(tempCanvas, 0, 0, sample.width, sample.height, dx, dy, dw, dh);
        ctx.restore();
        covered++;
    }
    return covered;
}

/**
 * Render the full-resolution processed image to a new canvas and return it as a Blob.
 */
export async function renderToBlob(
    image: HTMLImageElement,
    faces: FaceRegion[],
    mode: AnonymizationMode,
    intensity: number,
): Promise<Blob> {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');

    const size = { width: image.naturalWidth, height: image.naturalHeight };
    const covered = applyAnonymization(ctx, image, size, faces, mode, intensity, size.width, size.height);
    if (!covered || covered !== faces.length)
        throw new Error('Some areas could not be covered. Check the image and try again.');

    return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Failed to create blob'));
        }, 'image/png');
    });
}
