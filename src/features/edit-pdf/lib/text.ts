import type { PlacedBox } from '@/features/sign-pdf/placement';
import type { FontFamily, TextItem } from '../types';

export const LINE_HEIGHT = 1.2;
/** Distance from the top of a line to its baseline, in font sizes (Arial metrics at LINE_HEIGHT). */
export const BASELINE = 0.946;
export const MIN_SIZE = 6;
export const MAX_SIZE = 120;
export const FONT_STACKS: Record<FontFamily, string> = {
    sans: 'Helvetica, Arial, sans-serif',
    serif: '"Times New Roman", Times, serif',
    mono: '"Courier New", Courier, monospace',
};

type FontStyle = Pick<TextItem, 'family' | 'bold' | 'italic'>;

/** A CSS font shorthand for the preview, the measuring canvas and the image fallback. */
export function cssFont({ family, bold, italic }: FontStyle, size: number) {
    return `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${size}px ${FONT_STACKS[family]}`;
}

let measuring: CanvasRenderingContext2D | null = null;

function context() {
    measuring ??= document.createElement('canvas').getContext('2d');
    if (!measuring) throw new Error('Canvas is not available in this browser.');
    return measuring;
}

/** Width and height in points of a block of text, the same way the page preview lays it out. */
export function measureText(text: string, size: number, style: FontStyle) {
    const ctx = context();
    ctx.font = cssFont(style, size);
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
    ...style
}: Pick<TextItem, 'text' | 'size' | 'color' | 'family' | 'bold' | 'italic'> & { box: PlacedBox }) {
    const scale = 3;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(box.width * scale);
    canvas.height = Math.ceil(box.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    ctx.font = cssFont(style, size * scale);
    ctx.fillStyle = color;
    text.split('\n').forEach((line, i) => ctx.fillText(line, 0, (i * LINE_HEIGHT + BASELINE) * size * scale));
    return canvas.toDataURL('image/png');
}
