import { STAMP_UNITS_PER_POINT } from '../constants';
import type { PDFStamp } from '../types';

// iOS Safari refuses canvases above roughly 16.7 million pixels.
const MAX_CANVAS_PIXELS = 16_000_000;
/** About 288 dpi in the exported PDF. */
const PIXELS_PER_POINT = 4;
const PADDING = 10;
const LINE_HEIGHT = 1.35;

interface Line {
    text: string;
    size: number;
    bold?: boolean;
    alpha?: number;
}

function setFont(ctx: CanvasRenderingContext2D, size: number, bold = false) {
    ctx.font = `${bold ? 'bold ' : ''}${size}px Helvetica, sans-serif`;
}

/** Splits text into lines that fit, breaking inside words only when one is too long (or has no spaces). */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    return text.split('\n').flatMap((paragraph) => {
        const lines: string[] = [];
        let line = '';
        const fits = (value: string) => ctx.measureText(value).width <= maxWidth;
        for (const token of paragraph.split(/(\s+)/)) {
            if (fits(line + token)) {
                line += token;
                continue;
            }
            if (line.trim()) {
                lines.push(line.trimEnd());
                line = '';
            }
            for (const character of token.trimStart()) {
                if (line && !fits(line + character)) {
                    lines.push(line);
                    line = '';
                }
                line += character;
            }
        }
        lines.push(line.trimEnd());
        return lines;
    });
}

function drawCentred(ctx: CanvasRenderingContext2D, lines: Line[], width: number, height: number) {
    const total = lines.reduce((sum, line) => sum + line.size * LINE_HEIGHT, 0);
    let y = (height - total) / 2;
    ctx.textAlign = 'center';
    for (const { text, size, bold, alpha = 1 } of lines) {
        setFont(ctx, size, bold);
        // Shrink long text to fit instead of letting it run past the border.
        const overflow = ctx.measureText(text).width / (width - PADDING * 2);
        if (overflow > 1) setFont(ctx, size / overflow, bold);
        ctx.globalAlpha = alpha;
        ctx.fillText(text, width / 2, y + (size * LINE_HEIGHT) / 2);
        y += size * LINE_HEIGHT;
    }
}

function drawList(ctx: CanvasRenderingContext2D, stamp: PDFStamp, width: number) {
    const size = stamp.fontSize;
    const itemSize = size * 0.85;
    const isChecklist = stamp.type === 'checklist';
    const indent = isChecklist ? itemSize + 6 : 0;
    let y = PADDING + (size * LINE_HEIGHT) / 2;

    ctx.textAlign = 'left';
    setFont(ctx, size, true);
    ctx.fillText(isChecklist ? stamp.checklistTitle || 'Checklist' : 'Notes', PADDING, y);
    y += (size * LINE_HEIGHT) / 2 + (itemSize * LINE_HEIGHT) / 2;

    const items = isChecklist
        ? (stamp.checklist ?? [])
        : [{ text: stamp.notes ?? '', checked: false }];

    setFont(ctx, itemSize);
    for (const item of items) {
        ctx.globalAlpha = 1;
        if (isChecklist) {
            const top = y - itemSize / 2;
            ctx.lineWidth = 1.2;
            ctx.strokeRect(PADDING, top, itemSize, itemSize);
            if (item.checked) {
                ctx.beginPath();
                ctx.moveTo(PADDING + itemSize * 0.2, top + itemSize * 0.55);
                ctx.lineTo(PADDING + itemSize * 0.42, top + itemSize * 0.76);
                ctx.lineTo(PADDING + itemSize * 0.82, top + itemSize * 0.26);
                ctx.stroke();
            }
        }
        ctx.globalAlpha = item.checked ? 0.6 : 0.9;
        for (const line of wrapText(ctx, item.text, width - PADDING * 2 - indent)) {
            ctx.fillText(line, PADDING + indent, y);
            if (item.checked) ctx.fillRect(PADDING + indent, y, ctx.measureText(line).width, 1);
            y += itemSize * LINE_HEIGHT;
        }
    }
}

function textLines(stamp: PDFStamp): Line[] {
    const size = stamp.fontSize;
    const date = stamp.date ?? '';
    if (stamp.type === 'approval') {
        return [
            { text: stamp.label || stamp.status?.toUpperCase() || 'APPROVED', size: size * 1.4, bold: true },
            ...[stamp.signerName ?? '', date]
                .filter(Boolean)
                .map((text) => ({ text, size: size * 0.75, alpha: 0.8 })),
        ];
    }
    if (stamp.type === 'date') {
        return [
            { text: stamp.dateLabel || 'Date', size, bold: true },
            { text: date, size: size * 1.2 },
        ];
    }
    const amount = Number(stamp.costAmount || '0');
    const shown = Number.isFinite(amount) ? amount.toLocaleString() : (stamp.costAmount ?? '');
    return [
        { text: stamp.costLabel || 'Total', size, bold: true },
        { text: `${stamp.costCurrency ?? ''} ${shown}`.trim(), size: size * 1.3, bold: true },
    ];
}

/**
 * Draws a stamp (without rotation or opacity) into a canvas. The preview and the export
 * both use it, so what is on screen is what lands in the PDF, in any script.
 */
export function drawStamp(canvas: HTMLCanvasElement, stamp: PDFStamp) {
    const width = stamp.width * STAMP_UNITS_PER_POINT;
    const height = stamp.height * STAMP_UNITS_PER_POINT;
    const scale = Math.min(PIXELS_PER_POINT / STAMP_UNITS_PER_POINT, Math.sqrt(MAX_CANVAS_PIXELS / (width * height)));
    canvas.width = Math.max(1, Math.floor(width * scale));
    canvas.height = Math.max(1, Math.floor(height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);

    ctx.fillStyle = stamp.backgroundColor;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = stamp.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, width - 2, height - 2);
    ctx.strokeStyle = stamp.color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(4, 4, width - 8, height - 8);

    ctx.beginPath();
    ctx.rect(5, 5, width - 10, height - 10);
    ctx.clip();
    ctx.fillStyle = stamp.color;
    ctx.textBaseline = 'middle';

    if (stamp.type === 'checklist' || stamp.type === 'notes') drawList(ctx, stamp, width);
    else drawCentred(ctx, textLines(stamp), width, height);
}

export function stampToPng(stamp: PDFStamp): string {
    const canvas = document.createElement('canvas');
    drawStamp(canvas, stamp);
    return canvas.toDataURL('image/png');
}
