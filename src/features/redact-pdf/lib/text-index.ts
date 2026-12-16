import { apply, multiply, spanRect, union, type Rect } from './geometry';
import type { TextMatch } from './patterns';

/** One line of text on a page, with the view-space box of every character in `text`. */
export interface TextLine {
    text: string;
    rects: Rect[];
    /** What a match on each character hides, where that is more than the character itself. */
    cover?: Rect[];
}

/** The parts of a pdf.js text item that matter here. */
export interface RawTextItem {
    str: string;
    /** Text space (font size 1) to PDF user space. */
    transform: number[];
    /** Advance of the whole string in user space. */
    width: number;
    fontFamily?: string;
}

/** Width of `text` in any unit; only the ratios between prefixes are used. */
export type Measure = (text: string, fontFamily?: string) => number;

export const countChars: Measure = (text) => text.length;

/** Items further apart than this many font sizes are not joined into one line. */
const LINE_BREAK_GAP = 3;
const SPACE_GAP = 0.15;

interface Placed {
    text: string;
    rects: Rect[];
    upright: boolean;
    x: number;
    end: number;
    baseline: number;
    size: number;
}

function place(item: RawTextItem, view: readonly number[], measure: Measure): Placed | null {
    const fontScale = Math.hypot(item.transform[0], item.transform[1]);
    if (item.str === '' || !(item.width > 0) || fontScale === 0) return null;
    const m = multiply(view, item.transform);
    const advance = item.width / fontScale;
    const total = measure(item.str, item.fontFamily) || item.str.length;
    const at = (i: number) => (advance * measure(item.str.slice(0, i), item.fontFamily)) / total;
    const rects = Array.from(item.str, (_, i) => spanRect(m, at(i), at(i + 1)));
    const [x, baseline] = apply(m, 0, 0);
    return {
        text: item.str,
        rects,
        upright: Math.abs(m[1]) <= 0.01 * Math.abs(m[0]) && m[0] > 0,
        x,
        end: apply(m, advance, 0)[0],
        baseline,
        size: Math.hypot(m[2], m[3]),
    };
}

/**
 * Joins a page's text items into lines a search can run across, so a phrase split over several
 * items is still found. `view` maps PDF user space to view space. Turned text keeps one line per
 * item. Character positions follow `measure`, which defaults to equal widths.
 */
export function buildLines(items: RawTextItem[], view: readonly number[], measure: Measure = countChars): TextLine[] {
    const placed = items.map((item) => place(item, view, measure)).filter((p): p is Placed => p !== null);
    const lines: TextLine[] = placed.filter((p) => !p.upright).map(({ text, rects }) => ({ text, rects }));

    const upright = placed.filter((p) => p.upright).sort((a, b) => a.baseline - b.baseline || a.x - b.x);
    // Group by baseline first, then read each group left to right.
    const rows: Placed[][] = [];
    for (const part of upright) {
        const row = rows[rows.length - 1];
        if (row && Math.abs(row[0].baseline - part.baseline) < 0.3 * part.size) row.push(part);
        else rows.push([part]);
    }
    for (const row of rows) {
        row.sort((a, b) => a.x - b.x);
        let line: TextLine | null = null;
        let last: Placed | null = null;
        for (const part of row) {
            const gap = last ? part.x - last.end : 0;
            if (!line || !last || gap > LINE_BREAK_GAP * part.size) {
                line = { text: '', rects: [] };
                lines.push(line);
            } else if (gap > SPACE_GAP * part.size && !/\s$/.test(line.text) && !/^\s/.test(part.text)) {
                const before = line.rects[line.rects.length - 1];
                line.text += ' ';
                line.rects.push({ x: before.x + before.width, y: before.y, width: 0, height: before.height });
            }
            line.text += part.text;
            line.rects.push(...part.rects);
            last = part;
        }
    }
    return lines;
}

/** A word read by OCR, with its box in view space. */
export interface OcrWord {
    text: string;
    rect: Rect;
}

/**
 * Lines of OCR words, so the same search runs over scanned pages. Characters share their word's box
 * evenly, which is only a guess at where each one is, so a match hides every word it touches whole.
 */
export function linesFromWords(lines: OcrWord[][]): TextLine[] {
    return lines
        .map((words) => {
            const line: Required<TextLine> = { text: '', rects: [], cover: [] };
            for (const { text, rect } of words) {
                if (!text) continue;
                if (line.text) {
                    line.text += ' ';
                    line.rects.push({ ...rect, width: 0 });
                    line.cover.push({ ...rect, width: 0 });
                }
                const step = rect.width / text.length;
                for (let i = 0; i < text.length; i++) {
                    line.text += text[i];
                    line.rects.push({ x: rect.x + i * step, y: rect.y, width: step, height: rect.height });
                    line.cover.push(rect);
                }
            }
            return line;
        })
        .filter((line) => line.text.length > 0);
}

/** A match located on the page. */
export interface Located {
    rect: Rect;
    text: string;
}

/** Room around a match, so measuring a little off never leaves the edge of a glyph showing. */
const PAD = 1;

/** The box around each match, with surrounding white space left out. */
export function locate(line: TextLine, matches: TextMatch[]): Located[] {
    const found: Located[] = [];
    for (const match of matches) {
        let { start, end } = match;
        while (start < end && /\s/.test(line.text[start])) start++;
        while (end > start && /\s/.test(line.text[end - 1])) end--;
        if (start === end) continue;
        const boxes = line.cover ?? line.rects;
        let rect = boxes[start];
        for (let i = start + 1; i < end; i++) {
            // The space between OCR words has no width and starts at the next word, so it adds nothing.
            if (boxes[i].width > 0) rect = union(rect, boxes[i]);
        }
        found.push({
            text: line.text.slice(start, end),
            rect: { x: rect.x - PAD, y: rect.y - PAD, width: rect.width + 2 * PAD, height: rect.height + 2 * PAD },
        });
    }
    return found;
}

const inside = (r: Rect, box: Rect) => {
    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2;
    return cx >= box.x && cx <= box.x + box.width && cy >= box.y && cy <= box.y + box.height;
};

/**
 * The words a box hides: characters whose centre is inside the box, split on white space.
 * Words shorter than `minLength` are left out, since they would show up everywhere when the
 * result is checked.
 */
export function wordsUnder(lines: TextLine[], box: Rect, minLength = 3): string[] {
    const words = new Set<string>();
    for (const line of lines) {
        let current = '';
        const flush = () => {
            if (current.trim().length >= minLength) words.add(current.trim());
            current = '';
        };
        for (let i = 0; i < line.text.length; i++) {
            const char = line.text[i];
            if (/\s/.test(char) || !inside(line.rects[i], box)) flush();
            else current += char;
        }
        flush();
    }
    return [...words];
}
