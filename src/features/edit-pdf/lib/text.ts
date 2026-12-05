import type { PlacedBox } from '@/features/sign-pdf/placement';
import type { TextItem } from '../types';

export const LINE_HEIGHT = 1.2;
/** Distance from the top of a line to its baseline, in font sizes (Arial metrics at LINE_HEIGHT). */
export const BASELINE = 0.946;
export const MIN_SIZE = 6;
export const MAX_SIZE = 120;
export const FONT_STACK = 'Helvetica, Arial, sans-serif';

let measuring: CanvasRenderingContext2D | null = null;

function context() {
    measuring ??= document.createElement('canvas').getContext('2d');
    if (!measuring) throw new Error('Canvas is not available in this browser.');
    return measuring;
}

/** Width and height in points of a block of text, the same way the page preview lays it out. */
export function measureText(text: string, size: number) {
    const ctx = context();
    ctx.font = `${size}px ${FONT_STACK}`;
    const lines = text.split('\n');
    return {
        width: Math.max(size / 2, ...lines.map((line) => ctx.measureText(line).width)),
        height: lines.length * size * LINE_HEIGHT,
    };
}

/** Text drawn into a transparent PNG for characters the built-in PDF font cannot encode. */
export function renderTextImage({
    text,
    size,
    color,
    box,
}: Pick<TextItem, 'text' | 'size' | 'color'> & { box: PlacedBox }) {
    const scale = 3;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(box.width * scale);
    canvas.height = Math.ceil(box.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    ctx.font = `${size * scale}px ${FONT_STACK}`;
    ctx.fillStyle = color;
    text.split('\n').forEach((line, i) => ctx.fillText(line, 0, (i * LINE_HEIGHT + BASELINE) * size * scale));
    return canvas.toDataURL('image/png');
}
