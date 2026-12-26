/** A piece of text on a page, in points from the top left corner. */
export interface TextItem {
    text: string;
    x: number;
    /** Baseline. */
    y: number;
    width: number;
    height: number;
    bold?: boolean;
}

export interface PageText {
    number: number;
    width: number;
    height: number;
    items: TextItem[];
}

export interface Line {
    y: number;
    height: number;
    items: TextItem[];
}

/** The lines of a table that sit on one page. */
export interface Part {
    page: number;
    lines: Line[];
}

export interface Table {
    parts: Part[];
    /** Where one column ends and the next begins, in points from the left. */
    splits: number[];
}

export interface Merge {
    row: number;
    from: number;
    to: number;
}

export interface Grid {
    rows: string[][];
    merges: Merge[];
}

/** Text this close to its neighbour is part of the same cell, in text heights. */
const WORD_GAP = 0.6;
/** A column gap may be crossed by this share of the lines, which leaves room for merged headings. */
const CROSSING_SHARE = 0.2;
const MIN_SPLIT_GAP = 3;
/** How far two pages' splits may differ and still belong to one table, in points. */
const SAME_COLUMN = 12;

/** Lines from top to bottom, each with its pieces joined into cell-sized runs from left to right. */
export function toLines(items: TextItem[]): Line[] {
    const lines: Line[] = [];
    for (const item of items.filter((entry) => entry.text.trim() !== '').sort((a, b) => a.y - b.y || a.x - b.x)) {
        const line = lines.at(-1);
        if (line && item.y - line.y <= line.height * 0.5) line.items.push(item);
        else lines.push({ y: item.y, height: item.height, items: [item] });
    }
    for (const line of lines) {
        const joined: TextItem[] = [];
        for (const item of line.items.sort((a, b) => a.x - b.x)) {
            const last = joined.at(-1);
            const gap = last ? item.x - (last.x + last.width) : Infinity;
            if (last && gap < line.height * WORD_GAP) {
                last.text = `${last.text.trimEnd()}${gap > line.height * 0.1 ? ' ' : ''}${item.text.trimStart()}`;
                last.width = item.x + item.width - last.x;
                last.bold &&= item.bold;
            } else {
                joined.push({ ...item, text: item.text.trim() });
            }
        }
        line.items = joined;
    }
    return lines;
}

/** Runs of lines that look tabular: two or more pieces each, with single lines allowed inside. */
function blocks(lines: Line[]): Line[][] {
    const found: Line[][] = [];
    let block: Line[] = [];
    const close = () => {
        while (block.length && block[block.length - 1].items.length < 2) block.pop();
        if (block.filter((line) => line.items.length > 1).length > 1) found.push(block);
        block = [];
    };
    lines.forEach((line, index) => {
        const above = lines[index - 1];
        const near = above !== undefined && line.y - above.y <= Math.max(line.height, above.height) * 3;
        if (block.length && !near) close();
        const tabular = line.items.length > 1;
        const inside = block.length > 0 && block[block.length - 1].items.length > 1;
        // A merged heading stands alone above the columns it covers, away from the left edge of the table.
        const next = lines[index + 1];
        const heading =
            !block.length && next !== undefined && next.items.length > 1 && line.items[0].x > next.items[1].x * 0.9;
        if (tabular || inside || heading) block.push(line);
        else close();
    });
    close();
    return found;
}

/** A bullet, a dash, or a letter or number with a full stop or bracket: what starts a list item. */
const LIST_MARKER = /^(?:[•●○◦▪■‣–—-]|\(?[a-z0-9]{1,2}[.)])$/i;

/** A marker in the first column with text beside it is a list, however neatly the two line up. */
function isList(lines: Line[]): boolean {
    const rows = lines.filter((line) => line.items.length > 1);
    return rows.length > 0 && rows.every((line) => LIST_MARKER.test(line.items[0].text));
}

/** The middles of the vertical gaps that nearly every line leaves open. */
export function findSplits(lines: Line[]): number[] {
    const items = lines.flatMap((line) => line.items);
    const left = Math.floor(Math.min(...items.map((item) => item.x)));
    const right = Math.ceil(Math.max(...items.map((item) => item.x + item.width)));
    const crossing = new Array<number>(right - left).fill(0);
    for (const line of lines) {
        if (line.items.length < 2) continue;
        for (const item of line.items) {
            for (let x = Math.floor(item.x); x < Math.ceil(item.x + item.width); x++) crossing[x - left]++;
        }
    }
    const allowed = Math.floor(lines.length * CROSSING_SHARE);
    // Columns must be used by more lines than may cross a gap, or a sparse column would count as one.
    const splits: number[] = [];
    let start = -1;
    let seenText = false;
    for (let i = 0; i < crossing.length; i++) {
        if (crossing[i] <= allowed) {
            if (start < 0) start = i;
            continue;
        }
        if (start >= 0 && seenText && i - start >= MIN_SPLIT_GAP) splits.push(left + (start + i) / 2);
        start = -1;
        seenText = true;
    }
    return splits;
}

const linesOf = (table: { parts: Part[] }) => table.parts.flatMap((part) => part.lines);

const columnsMatch = (a: number[], b: number[]) =>
    a.length === b.length && a.every((split, i) => Math.abs(split - b[i]) <= SAME_COLUMN);

/** Every table in the document, joining one that carries on at the top of the next page. */
export function findTables(pages: PageText[]): Table[] {
    const tables: Table[] = [];
    let open: Table | null = null;
    for (const page of pages) {
        const found = blocks(toLines(page.items));
        found.forEach((lines, index) => {
            if (isList(lines)) return;
            const splits = findSplits(lines);
            if (splits.length === 0) return;
            if (index === 0 && open && columnsMatch(open.splits, splits)) {
                open.parts.push({ page: page.number, lines });
                open.splits = findSplits(linesOf(open));
            } else {
                tables.push({ parts: [{ page: page.number, lines }], splits });
            }
        });
        open = found.length ? (tables.at(-1) ?? null) : null;
    }
    return tables;
}

const columnAt = (x: number, splits: number[]) => splits.filter((split) => split < x).length;

/** The cells of a table for the given splits. A header repeated on a later page is left out. */
export function toGrid(table: Table, splits: number[] = table.splits): Grid {
    const rows: string[][] = [];
    const merges: Merge[] = [];
    let header = '';
    table.parts.forEach((part, index) => {
        part.lines.forEach((line, position) => {
            const row = new Array<string>(splits.length + 1).fill('');
            const spans: Merge[] = [];
            for (const item of line.items) {
                // A little overlap past a split is not a merged cell.
                const slack = Math.min(line.height * 0.3, item.width / 4);
                const from = columnAt(item.x + slack, splits);
                const to = columnAt(item.x + item.width - slack, splits);
                row[from] = row[from] ? `${row[from]} ${item.text}` : item.text;
                if (to > from) spans.push({ row: rows.length, from, to });
            }
            const key = row.join('\u0000');
            if (index === 0 && position === 0) header = key;
            else if (position === 0 && key === header) return;
            rows.push(row);
            merges.push(...spans);
        });
    });
    return { rows, merges };
}
