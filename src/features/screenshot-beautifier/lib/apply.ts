import type { Box, Rect, RedactStyle } from '../types';
import { createCanvas } from './canvas';
import { destroyRegions } from './redact';

/**
 * A copy of the screenshot with the boxes that are on destroyed. Everything drawn or saved starts from
 * this. Only the pixels around each box are read, so a huge picture does not need a second full buffer.
 */
export function applyBoxes(source: HTMLCanvasElement, boxes: Box[], style: RedactStyle) {
    const rects = boxes.filter((box) => box.on).map((box) => box.rect);
    if (rects.length === 0) return source;
    const { canvas, ctx } = createCanvas(source.width, source.height);
    ctx.drawImage(source, 0, 0);
    for (const rect of rects) {
        // Two pixels more on every side: the blur takes its colours from there.
        const left = Math.max(0, Math.floor(rect.x) - 2);
        const top = Math.max(0, Math.floor(rect.y) - 2);
        const width = Math.min(canvas.width, Math.ceil(rect.x + rect.width) + 2) - left;
        const height = Math.min(canvas.height, Math.ceil(rect.y + rect.height) + 2) - top;
        if (width <= 0 || height <= 0) continue;
        const pixels = ctx.getImageData(left, top, width, height);
        const local = (r: Rect) => ({ ...r, x: r.x - left, y: r.y - top });
        destroyRegions(pixels, rects.map(local), style, [local(rect)]);
        ctx.putImageData(pixels, left, top);
    }
    return canvas;
}
