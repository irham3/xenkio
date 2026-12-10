import type { Box, Stroke } from '../types';

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Draws strokes as solid round lines, in picture pixels moved by `origin` and multiplied by `scale`. */
export function drawStrokes(context: Context, strokes: Stroke[], scale: number, origin = { x: 0, y: 0 }): void {
    context.lineCap = 'round';
    context.lineJoin = 'round';
    for (const { points, radius } of strokes) {
        const [first, ...rest] = points.map((p) => ({ x: (p.x - origin.x) * scale, y: (p.y - origin.y) * scale }));
        context.beginPath();
        if (rest.length === 0) {
            context.arc(first.x, first.y, radius * scale, 0, Math.PI * 2);
            context.fill();
            continue;
        }
        context.lineWidth = 2 * radius * scale;
        context.moveTo(first.x, first.y);
        for (const point of rest) context.lineTo(point.x, point.y);
        context.stroke();
    }
}

/** One byte per pixel of `crop`: 1 where a stroke covers it. */
export function rasterize(strokes: Stroke[], crop: Box): Uint8Array {
    const context = new OffscreenCanvas(crop.width, crop.height).getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Canvas is not available in this browser.');
    drawStrokes(context, strokes, 1, crop);
    const { data } = context.getImageData(0, 0, crop.width, crop.height);
    const mask = new Uint8Array(crop.width * crop.height);
    for (let p = 0; p < mask.length; p++) mask[p] = data[p * 4 + 3] >= 128 ? 1 : 0;
    return mask;
}
