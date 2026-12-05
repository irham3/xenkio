import type { PlacedBox } from '@/features/sign-pdf/placement';
import type { FontFamily, TextItem } from '../types';

export const LINE_HEIGHT = 1.2;
/** Distance from the top of a line to its baseline, in font sizes (Arial metrics at LINE_HEIGHT). */
export const BASELINE = 0.946;
export const MIN_SIZE = 6;
export const MAX_SIZE = 120;
const STANDARD_STACKS = {
    sans: 'Helvetica, Arial, sans-serif',
    serif: '"Times New Roman", Times, serif',
    mono: '"Courier New", Courier, monospace',
} as const;

export const isCustom = (family: FontFamily): family is `custom:${string}` => family.startsWith('custom:');

/** The CSS family name a custom font is registered under. */
export const customFace = (family: `custom:${string}`) => `xenkio-${family.slice(7)}`;

export const fontStack = (family: FontFamily) =>
    isCustom(family) ? `"${customFace(family)}", sans-serif` : STANDARD_STACKS[family];

export const decorationOf = ({ underline, strike }: Pick<TextItem, 'underline' | 'strike'>) =>
    [underline && 'underline', strike && 'line-through'].filter(Boolean).join(' ') || 'none';

type FontStyle = Pick<TextItem, 'family' | 'bold' | 'italic'>;

/** A CSS font shorthand for the preview, the measuring canvas and the image fallback. */
export function cssFont({ family, bold, italic }: FontStyle, size: number) {
    return `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${size}px ${fontStack(family)}`;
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
    underline,
    strike,
    ...style
}: Pick<TextItem, 'text' | 'size' | 'color' | 'family' | 'bold' | 'italic' | 'underline' | 'strike'> & {
    box: PlacedBox;
}) {
    const scale = 3;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(box.width * scale);
    canvas.height = Math.ceil(box.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    ctx.font = cssFont(style, size * scale);
    ctx.fillStyle = color;
    text.split('\n').forEach((line, i) => {
        const base = (i * LINE_HEIGHT + BASELINE) * size * scale;
        ctx.fillText(line, 0, base);
        const width = ctx.measureText(line).width;
        ctx.fillRect(0, base + 0.12 * size * scale, underline ? width : 0, 0.06 * size * scale);
        ctx.fillRect(0, base - 0.3 * size * scale, strike ? width : 0, 0.06 * size * scale);
    });
    return canvas.toDataURL('image/png');
}
