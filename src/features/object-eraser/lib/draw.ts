import type { Box, Stroke } from '../types';
import { dilate } from './region';

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Draws the selection, mark by mark, in picture pixels moved by `origin` and multiplied by `scale`. */
export function drawStrokes(context: Context, strokes: Stroke[], scale: number, origin = { x: 0, y: 0 }): void {
    context.lineCap = 'round';
    context.lineJoin = 'round';
    for (const { points, radius, closed, subtract } of strokes) {
        context.globalCompositeOperation = subtract ? 'destination-out' : 'source-over';
        const [first, ...rest] = points.map((p) => ({ x: (p.x - origin.x) * scale, y: (p.y - origin.y) * scale }));
        context.beginPath();
        if (rest.length === 0) {
            context.arc(first.x, first.y, radius * scale, 0, Math.PI * 2);
            context.fill();
            continue;
        }
        context.moveTo(first.x, first.y);
        for (const point of rest) context.lineTo(point.x, point.y);
        if (closed) context.fill();
        else {
            context.lineWidth = 2 * radius * scale;
            context.stroke();
        }
    }
    context.globalCompositeOperation = 'source-over';
}

function offscreen(width: number, height: number) {
    const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Canvas is not available in this browser.');
    return context;
}

/** One byte per pixel of `box`: 1 where a stroke covers it. */
export function rasterize(strokes: Stroke[], box: Box): Uint8Array {
    const context = offscreen(box.width, box.height);
    drawStrokes(context, strokes, 1, box);
    const { data } = context.getImageData(0, 0, box.width, box.height);
    const mask = new Uint8Array(box.width * box.height);
    for (let p = 0; p < mask.length; p++) mask[p] = data[p * 4 + 3] >= 128 ? 1 : 0;
    return mask;
}

/** The selection over `box`, drawn at `size` × `size`: 1 wherever it covers any part of a pixel. */
function selectionAt(strokes: Stroke[], box: Box, size: number): Uint8Array {
    const context = offscreen(size, size);
    context.setTransform(size / box.width, 0, 0, size / box.height, 0, 0);
    drawStrokes(context, strokes, 1, box);
    const { data } = context.getImageData(0, 0, size, size);
    const mask = new Uint8Array(size * size);
    for (let p = 0; p < mask.length; p++) mask[p] = data[p * 4 + 3] > 0 ? 1 : 0;
    return mask;
}

/** Whether anything is still selected inside `box` after the subtractions. */
export const isSelected = (strokes: Stroke[], box: Box, size: number) => selectionAt(strokes, box, size).includes(1);

/**
 * The crop brought to model size straight from the picture: see-through parts on white, and the selection,
 * grown by the soft edge, as the hole.
 */
export function modelInput(picture: HTMLCanvasElement, crop: Box, strokes: Stroke[], grow: number, size: number) {
    const image = offscreen(size, size);
    image.fillStyle = '#ffffff';
    image.fillRect(0, 0, size, size);
    image.imageSmoothingQuality = 'high';
    image.drawImage(picture, crop.x, crop.y, crop.width, crop.height, 0, 0, size, size);
    const reach = Math.ceil((grow * size) / Math.min(crop.width, crop.height));
    const hole = new Uint8Array(size * size * 4);
    dilate(selectionAt(strokes, crop, size), size, size, reach).forEach((value, p) => (hole[p * 4 + 3] = value * 255));
    return { image: image.getImageData(0, 0, size, size).data.buffer, hole: hole.buffer };
}
