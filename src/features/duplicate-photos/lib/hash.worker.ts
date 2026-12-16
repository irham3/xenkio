/// <reference lib="webworker" />
import { fingerprint } from './hash';

const SIDE = 128;
const canvas = new OffscreenCanvas(SIDE, SIDE);
const context = canvas.getContext('2d', { willReadFrequently: true });

self.onmessage = async ({ data: { id, file } }: MessageEvent<{ id: number; file: File }>) => {
    try {
        if (!context) throw new Error('No canvas');
        const bitmap = await createImageBitmap(file);
        const { width, height } = bitmap;
        context.imageSmoothingQuality = 'high';
        context.drawImage(bitmap, 0, 0, SIDE, SIDE);
        bitmap.close();
        const pixels = context.getImageData(0, 0, SIDE, SIDE).data;
        const grey = new Uint8Array(SIDE * SIDE);
        const colour: [number, number, number] = [0, 0, 0];
        for (let i = 0; i < grey.length; i++) {
            const [r, g, b] = [pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]];
            grey[i] = 0.299 * r + 0.587 * g + 0.114 * b;
            colour[0] += r / grey.length;
            colour[1] += g / grey.length;
            colour[2] += b / grey.length;
        }
        self.postMessage({ id, width, height, print: fingerprint({ data: grey, size: SIDE }, colour) });
    } catch {
        self.postMessage({ id });
    }
};
