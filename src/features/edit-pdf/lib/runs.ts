import type { PDFPageProxy } from 'pdfjs-dist';
import type { FontFamily, TextRun } from '../types';

/** Neighbours closer than this many font sizes belong to the same line. */
const MERGE_GAP = 0.35;
const SPACE_GAP = 0.15;

function fontInfo(page: PDFPageProxy, fontName: string, generic: string | undefined) {
    let name = '';
    try {
        const font: unknown = page.commonObjs.get(fontName);
        if (font && typeof font === 'object' && 'name' in font && typeof font.name === 'string') name = font.name;
    } catch {
        // Not loaded yet: the generic family pdf.js reports is enough.
    }
    name = name.replace(/^[A-Z]{6}\+/, '');
    const family: FontFamily =
        /courier|mono|consolas/i.test(name) || generic === 'monospace'
            ? 'mono'
            : !/sans|arial|helvet/i.test(name) &&
                (/times|serif|georgia|garamond|minion|palatino|cambria|roman/i.test(name) ||
                    (!name && generic === 'serif'))
              ? 'serif'
              : 'sans';
    return {
        fontName: name || undefined,
        family,
        bold: /bold|black|heavy|demi|[-_]bd/i.test(name),
        italic: /italic|oblique|[-_]it\b|it$/i.test(name),
    };
}

type Matrix = number[];

/** `a` applied after `b`, both in pdf.js's [a, b, c, d, e, f] order. */
const multiply = (a: Matrix, b: Matrix): Matrix => [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
];

/**
 * Upright text on the page, joined into lines of one font and size.
 * Rotated or skewed text is left out: it cannot be redrawn faithfully.
 */
export async function extractRuns(page: PDFPageProxy, pageIndex: number, rotation = 0): Promise<TextRun[]> {
    const view = page.getViewport({ scale: 1, rotation: (page.rotate + rotation) % 360 });
    const content = await page.getTextContent();
    const parts: (TextRun & { fontId: string })[] = [];

    for (const item of content.items) {
        if (!('str' in item) || item.str.trim() === '') continue;
        // In view space, so text that is upright in the file but turned on screen is left out.
        const m = multiply(view.transform, item.transform);
        if (Math.abs(m[1]) > 0.01 * Math.abs(m[0]) || m[0] < 0) continue;
        parts.push({
            id: '',
            text: item.str,
            x: m[4],
            baseline: m[5],
            width: item.width,
            size: Math.hypot(m[0], m[1]),
            fontId: item.fontName,
            ...fontInfo(page, item.fontName, content.styles[item.fontName]?.fontFamily),
        });
    }

    parts.sort((a, b) => a.baseline - b.baseline || a.x - b.x);
    const lines: (TextRun & { fontId: string })[] = [];
    for (const part of parts) {
        const last = lines[lines.length - 1];
        const gap = last ? part.x - (last.x + last.width) : 0;
        if (
            last &&
            last.fontId === part.fontId &&
            Math.abs(last.baseline - part.baseline) < 0.3 * part.size &&
            Math.abs(last.size - part.size) < 0.5 &&
            gap < MERGE_GAP * part.size &&
            part.x >= last.x
        ) {
            const space = gap > SPACE_GAP * part.size && !/\s$/.test(last.text) && !/^\s/.test(part.text);
            last.text += (space ? ' ' : '') + part.text;
            last.width = part.x + part.width - last.x;
        } else {
            lines.push({ ...part });
        }
    }
    return lines.map((line, i) => ({
        id: `${pageIndex}:${i}`,
        text: line.text.replace(/\s+$/, ''),
        x: line.x,
        baseline: line.baseline,
        width: line.width,
        size: line.size,
        family: line.family,
        fontName: line.fontName,
        bold: line.bold,
        italic: line.italic,
    }));
}

/** The part of the page a run covers, from its own box when it was read from a picture. */
export function runArea(run: TextRun) {
    return run.area ?? { x: run.x, y: run.baseline - run.size * 0.82, width: run.width, height: run.size * 1.05 };
}
