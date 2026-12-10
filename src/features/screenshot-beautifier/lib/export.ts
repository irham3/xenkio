import { encodeMozjpegPixels } from '@/features/image-compressor/lib/mozjpeg';
import type { Settings } from '../types';
/** Fixed by the WebP format itself. */
const WEBP_MAX_SIDE = 16_383;
import { createCanvas } from './canvas';
import { renderScene, type Scene } from './render';

/** The finished picture at export size: the chosen size, doubled if asked, never cut down. */
export function drawFinal(scene: Scene) {
    const { layout, settings } = scene;
    const device = settings.double ? 2 : 1;
    const final = createCanvas(Math.round(layout.width * device), Math.round(layout.height * device));
    renderScene(final.ctx, scene, device);
    return final;
}

export async function encode(scene: Scene, format: Settings['format'], quality: number): Promise<Blob> {
    const { canvas, ctx } = drawFinal(scene);
    const { width, height } = canvas;
    if (format === 'image/webp' && Math.max(width, height) > WEBP_MAX_SIDE)
        throw new Error(`WebP cannot be wider or taller than ${WEBP_MAX_SIDE} px. Save as PNG or JPEG.`);
    if (format === 'image/jpeg') {
        // JPEG has no transparency: put white behind whatever shows through.
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        try {
            const pixels = ctx.getImageData(0, 0, width, height).data.buffer;
            return new Blob([await encodeMozjpegPixels(pixels, width, height, quality)], { type: format });
        } catch {
            throw new Error(`The JPEG encoder ran out of memory at ${width} × ${height}. Save as PNG instead.`);
        }
    }
    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) =>
                blob
                    ? resolve(blob)
                    : reject(new Error(`This browser cannot save a ${width} × ${height} picture. Try 1× size.`)),
            format,
            quality,
        ),
    );
}
