import { encodeMozjpegPixels } from '@/features/image-compressor/lib/mozjpeg';
import type { Settings } from '../types';
import { outputScale } from './layout';
import { renderScene, type Scene } from './render';

function context(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    return ctx;
}

/** The finished picture at export size. */
export function drawFinal(scene: Scene): HTMLCanvasElement {
    const { layout, settings } = scene;
    const device = outputScale(layout.width, layout.height, settings.double ? 2 : 1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(layout.width * device);
    canvas.height = Math.round(layout.height * device);
    renderScene(context(canvas), scene, device);
    return canvas;
}

export async function encode(scene: Scene, format: Settings['format'], quality: number): Promise<Blob> {
    const canvas = drawFinal(scene);
    if (format === 'image/jpeg') {
        const ctx = context(canvas);
        // JPEG has no transparency: put white behind whatever shows through.
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer;
        const bytes = await encodeMozjpegPixels(pixels, canvas.width, canvas.height, quality);
        return new Blob([bytes], { type: format });
    }
    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be saved. Try 1× size.'))),
            format,
            quality,
        ),
    );
}
