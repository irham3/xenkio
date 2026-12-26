import {
    findTables,
    toGrid,
    toLines,
    type Line,
    type PageText,
    type TextItem,
} from '@/features/pdf-to-excel/lib/tables';
import { markdownTable, plain } from './table';

/** Running headers and footers sit in this part of the page height. */
const EDGE = 0.09;
const MAX_HEADING_LENGTH = 160;
/** Bold text only stands out as a heading while most of the document is not bold. */
const MAX_BOLD_SHARE = 0.3;
const LIST_ITEM = /^(?:[•●○◦▪■‣·]|[-–—](?=\s)|\(?(?:\d{1,2}|[a-z])[.)](?=\s))\s*/i;
const BULLET = /^[•●○◦▪■‣·–—-]\s*/;
/** "Page 3 of 9" and "3 / 9", with the numbers replaced. */
const PAGE_NUMBER = /^\W*(?:(?:page|halaman) #|# ?(?:of|dari|\/) ?#)(?: ?(?:of|dari|\/) ?#)?\W*$/i;
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

interface TextLine {
    text: string;
    x: number;
    right: number;
    y: number;
    height: number;
    bold: boolean;
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

const isAtEdge = ({ y }: { y: number }, page: PageText) => y < page.height * EDGE || y > page.height * (1 - EDGE);
const lineText = (line: Line) => line.items.map(({ text }) => text).join(' ');
/** Page numbers differ from page to page, so they do not count when lines are compared. */
const pattern = (text: string) => text.replace(/\d+/g, '#').replace(/\s+/g, ' ');

/** Pages without the lines that repeat at the top or bottom of many of them, or hold only a page number. */
function withoutRunningLines(pages: PageText[]): PageText[] {
    const seen = new Map<string, number>();
    const edges = pages.map((page) => toLines(page.items).filter((line) => isAtEdge(line, page)));
    for (const lines of edges) {
        for (const key of new Set(lines.map((line) => pattern(lineText(line)))))
            seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    // Left and right pages often have different headers, so half the pages is too much to ask.
    const enough = Math.max(3, pages.length * 0.4);
    return pages.map((page, index) => {
        const dropped = edges[index].filter((line) => {
            const key = pattern(lineText(line));
            const count = seen.get(key) ?? 0;
            // A number alone may be a total, unless other pages have one there too.
            return PAGE_NUMBER.test(key) || (/^\W*#\W*$/.test(key) && count > 1) || count >= enough;
        });
        const isDropped = (item: TextItem) => dropped.some((line) => Math.abs(line.y - item.y) <= line.height * 0.5);
        return { ...page, items: page.items.filter((item) => !isDropped(item)) };
    });
}

/** Where the gap between two columns of prose runs, if the page has them. */
function findGutter(runs: TextItem[], width: number): number | undefined {
    const wide = runs.filter((run) => run.width > width * 0.2);
    let best: { x: number; score: number } | undefined;
    for (let x = width * 0.35; x <= width * 0.65; x += 2) {
        const left = wide.filter((run) => run.x + run.width <= x);
        const right = wide.filter((run) => run.x >= x);
        const crossing = wide.length - left.length - right.length;
        const score = Math.min(left.length, right.length) - crossing / 2;
        if (score < 6 || (best && score <= best.score)) continue;
        // Rows of a table stand further apart than lines of prose.
        const gaps = left.slice(1).map((run, index) => (run.y - left[index].y) / run.height);
        if (median(gaps) < 1.8) best = { x, score };
    }
    return best?.x;
}

/** The runs of a page in reading order: what spans the page, then the left column, then the right one. */
function readingOrder(page: PageText): TextItem[][] {
    const runs = toLines(page.items).flatMap((line) => line.items);
    const gutter = findGutter(runs, page.width);
    if (gutter === undefined) return [runs];
    const flows: TextItem[][] = [];
    let spanning: TextItem[] = [];
    let left: TextItem[] = [];
    let right: TextItem[] = [];
    const flush = () => {
        flows.push(...[spanning, left, right].filter((flow) => flow.length > 0));
        [spanning, left, right] = [[], [], []];
    };
    for (const run of runs) {
        if (run.x < gutter && run.x + run.width > gutter) {
            if (left.length || right.length) flush();
            spanning.push(run);
        } else {
            (run.x < gutter ? left : right).push(run);
        }
    }
    flush();
    return flows;
}

function toTextLine(line: Line): TextLine {
    const first = line.items[0];
    const last = line.items[line.items.length - 1];
    return {
        // Dot leaders of a contents page.
        text: plain(lineText(line)).replace(/(?:\s*[.…]){4,}\s*/g, ' ... '),
        x: first.x,
        right: last.x + last.width,
        y: line.y,
        height: Math.max(...line.items.map(({ height }) => height)),
        bold: line.items.every(({ bold }) => bold),
    };
}

/** The text height most characters have. */
function bodyHeight(pages: PageText[]): number {
    const counts = new Map<number, number>();
    for (const { text, height } of pages.flatMap(({ items }) => items)) {
        const size = Math.round(height * 2) / 2;
        counts.set(size, (counts.get(size) ?? 0) + text.length);
    }
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
}

type HeadingLevel = (line: TextLine) => number | undefined;

function isMostlyRegular(pages: PageText[]): boolean {
    const items = pages.flatMap((page) => page.items);
    const length = (list: TextItem[]) => list.reduce((sum, { text }) => sum + text.length, 0);
    return length(items.filter(({ bold }) => bold)) < length(items) * MAX_BOLD_SHARE;
}

/** Text clearly larger than the body is a heading, the largest at level one. Bold lines come a level below. */
function headingLevels(pages: PageText[]): HeadingLevel {
    const body = bodyHeight(pages);
    const boldStandsOut = isMostlyRegular(pages);
    const isLarger = (height: number) => height > body * 1.12;
    const sizes: number[] = [];
    const heights = pages.flatMap(({ items }) => items.map(({ height }) => height)).filter(isLarger);
    for (const height of heights.sort((a, b) => b - a)) {
        if (sizes.length === 0 || height < sizes[sizes.length - 1] * 0.94) sizes.push(height);
    }
    return ({ text, height, bold }) => {
        if (text.length > MAX_HEADING_LENGTH || !/\p{L}{2}/u.test(text)) return undefined;
        if (isLarger(height)) return Math.min(sizes.findIndex((size) => height >= size * 0.94) + 1, 4);
        const isTitle = bold && boldStandsOut && height > body * 0.9 && !/[.,;:]$/.test(text);
        return isTitle ? Math.min(sizes.length + 1, 5) : undefined;
    };
}

function joinLines(before: string, after: string, isShort: boolean): string {
    // A word split over two lines is one word again.
    if (/\p{L}-$/u.test(before) && /^\p{Ll}/u.test(after)) return before.slice(0, -1) + after;
    if (isShort) return `${before}\n${after}`;
    return CJK.test(before.slice(-1)) && CJK.test(after[0]) ? before + after : `${before} ${after}`;
}

/** Joins lines into paragraphs, list items and headings. */
function toBlocks(lines: TextLine[], levelOf: HeadingLevel): string[] {
    const left = Math.min(...lines.map(({ x }) => x));
    const right = Math.max(...lines.map((line) => line.right));
    const spacing = median(lines.slice(1).map((line, index) => line.y - lines[index].y));
    const blocks: { text: string; level?: number; isList: boolean }[] = [];
    lines.forEach((line, index) => {
        const level = levelOf(line);
        const isList = level === undefined && LIST_ITEM.test(line.text);
        const text = isList ? line.text.replace(BULLET, '- ') : line.text;
        const last = blocks.at(-1);
        const above = lines[index - 1];
        const isShort = above !== undefined && above.right < right - (right - left) * 0.25;
        const isIndented =
            line.x - left > line.height * 0.8 && above !== undefined && above.x - left < line.height * 0.5;
        const continues =
            last !== undefined &&
            !isList &&
            level === last.level &&
            (level === undefined
                ? line.y - above.y <= Math.max(spacing, line.height) * 1.35 &&
                  Math.abs(line.height - above.height) <= line.height * 0.15 &&
                  !(isShort && (/[.!?:]$/.test(above.text) || (last.isList && line.x <= above.x))) &&
                  (last.isList || !isIndented)
                : line.y - above.y <= line.height * 1.6);
        if (continues) last.text = joinLines(last.text, text, isShort && level === undefined && !last.isList);
        else blocks.push({ text, level, isList });
    });
    return blocks.reduce<string[]>((joined, { text, level, isList }, index) => {
        if (isList && blocks[index - 1]?.isList) joined[joined.length - 1] += `\n${text}`;
        // A comment in a script is not a heading.
        else joined.push(level === undefined ? text.replace(/^#/, '\\#') : `${'#'.repeat(level)} ${text}`);
        return joined;
    }, []);
}

/** Text that wraps inside a cell comes as rows with only that cell, which belong to the row above. */
function joinWrappedRows(rows: string[][]): string[][] {
    const joined: string[][] = [];
    for (const row of rows) {
        const filled = row.flatMap((text, column) => (text ? [column] : []));
        const above = joined.at(-1);
        if (above && filled.length === 1 && filled[0] > 0 && above[filled[0]]) {
            above[filled[0]] = joinLines(above[filled[0]], row[filled[0]], false);
        } else {
            joined.push([...row]);
        }
    }
    return joined;
}

function flowToMarkdown(runs: TextItem[], page: PageText, levelOf: HeadingLevel): string[] {
    const tables = findTables([{ ...page, items: runs }]).flatMap((table) => {
        const { rows } = toGrid(table);
        const filled = rows.flat().filter(Boolean).length / rows.flat().length;
        const lines = table.parts.flatMap((part) => part.lines);
        return rows.length > 1 && filled >= 0.4
            ? [
                  {
                      top: lines[0].y,
                      bottom: lines[lines.length - 1].y,
                      text: markdownTable(joinWrappedRows(rows).map((row) => row.map(plain))),
                  },
              ]
            : [];
    });
    const blocks: string[] = [];
    let pending: TextLine[] = [];
    const flush = () => {
        if (pending.length) blocks.push(...toBlocks(pending, levelOf));
        pending = [];
    };
    for (const line of toLines(runs).map(toTextLine)) {
        const table = tables.find(({ top, bottom }) => line.y >= top && line.y <= bottom);
        if (!table) pending.push(line);
        else if (line.y === table.top) {
            flush();
            blocks.push(table.text);
        }
    }
    flush();
    return blocks;
}

/** Markdown for each page that has text. */
export function pagesToMarkdown(pages: PageText[]): { number: number; markdown: string }[] {
    const cleaned = withoutRunningLines(pages);
    const levelOf = headingLevels(cleaned);
    return cleaned.flatMap((page) => {
        const blocks = readingOrder(page).flatMap((runs) => flowToMarkdown(runs, page, levelOf));
        return blocks.length ? [{ number: page.number, markdown: blocks.join('\n\n') }] : [];
    });
}
