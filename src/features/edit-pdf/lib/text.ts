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

type FontStyle = Pick<TextItem, 'family' | 'bold' | 'italic'> & Partial<Pick<TextItem, 'lineHeight' | 'letterSpacing'>>;

export const SCRIPT_SCALE = 0.65;
export const lineHeightOf = (item: Pick<TextItem, 'lineHeight'>) => item.lineHeight ?? LINE_HEIGHT;
/** Distance from the top of a line to its baseline: the line's own leading is split above and below. */
export const baselineOf = (item: Pick<TextItem, 'lineHeight'>) => BASELINE + (lineHeightOf(item) - LINE_HEIGHT) / 2;
/** Size the glyphs are drawn at; superscript and subscript are smaller. */
export const glyphSize = ({ size, script }: Pick<TextItem, 'size' | 'script'>) => (script ? size * SCRIPT_SCALE : size);
/** How far the baseline moves for superscript (up) and subscript (down), in font sizes. */
export const scriptShift = ({ script }: Pick<TextItem, 'script'>) =>
    script === 'super' ? -0.32 : script === 'sub' ? 0.14 : 0;
export const alignShare = ({ align }: Pick<TextItem, 'align'>) =>
    align === 'center' ? 0.5 : align === 'right' ? 1 : 0;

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
export function measureText(text: string, size: number, style: FontStyle & Pick<TextItem, 'script'>) {
    const ctx = context();
    ctx.font = cssFont(style, glyphSize({ size, script: style.script }));
    const lines = text.split('\n');
    const spacing = style.letterSpacing ?? 0;
    return {
        width: Math.max(size / 2, ...lines.map((line) => ctx.measureText(line).width + spacing * line.length)),
        height: lines.length * size * lineHeightOf(style),
    };
}

/** Text drawn into a transparent PNG for characters the built-in PDF font cannot encode. */
export function renderTextImage(item: TextItem) {
    const { text, size, color, box, underline, strike, highlight, letterSpacing = 0 } = item;
    const scale = 3;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(box.width * scale);
    canvas.height = Math.ceil(box.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    if (highlight) {
        ctx.fillStyle = highlight;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    const drawn = glyphSize(item);
    ctx.font = cssFont(item, drawn * scale);
    ctx.fillStyle = color;
    text.split('\n').forEach((line, i) => {
        const base = (i * lineHeightOf(item) + baselineOf(item) + scriptShift(item)) * size * scale;
        const width = ctx.measureText(line).width + letterSpacing * scale * line.length;
        const left = (canvas.width - width) * alignShare(item);
        if (letterSpacing) {
            let x = left;
            for (const char of line) {
                ctx.fillText(char, x, base);
                x += ctx.measureText(char).width + letterSpacing * scale;
            }
        } else {
            ctx.fillText(line, left, base);
        }
        ctx.fillRect(left, base + 0.12 * drawn * scale, underline ? width : 0, 0.06 * drawn * scale);
        ctx.fillRect(left, base - 0.3 * drawn * scale, strike ? width : 0, 0.06 * drawn * scale);
    });
    return canvas.toDataURL('image/png');
}
