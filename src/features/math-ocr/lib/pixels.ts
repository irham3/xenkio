import type { PercentCrop } from 'react-image-crop';
import { IMAGE_SIZE } from './models';

/** The chosen part of the picture, stretched to the square the model expects. */
export function formulaPixels(image: HTMLImageElement, crop?: PercentCrop): Float32Array {
    const area = crop && crop.width > 0 && crop.height > 0 ? crop : { x: 0, y: 0, width: 100, height: 100 };
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = IMAGE_SIZE;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser cannot draw the picture.');
    // Transparent pictures would otherwise read as black on black.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, IMAGE_SIZE, IMAGE_SIZE);
    context.imageSmoothingQuality = 'high';
    context.drawImage(
        image,
        (area.x / 100) * image.naturalWidth,
        (area.y / 100) * image.naturalHeight,
        (area.width / 100) * image.naturalWidth,
        (area.height / 100) * image.naturalHeight,
        0,
        0,
        IMAGE_SIZE,
        IMAGE_SIZE,
    );
    const { data } = context.getImageData(0, 0, IMAGE_SIZE, IMAGE_SIZE);
    const count = IMAGE_SIZE * IMAGE_SIZE;
    const pixels = new Float32Array(3 * count);
    for (let i = 0; i < count; i++) {
        for (let channel = 0; channel < 3; channel++) pixels[channel * count + i] = data[i * 4 + channel] / 127.5 - 1;
    }
    return pixels;
}
