export type DelimiterOption = 'auto' | ',' | '\t' | ';' | '|';
export type ConcreteDelimiter = Exclude<DelimiterOption, 'auto'>;
export type Alignment = 'auto' | 'left' | 'center' | 'right';
export type TableStyle = 'ascii' | 'unicode' | 'markdown';
type ColumnAlignment = Exclude<Alignment, 'auto'>;

export interface TableOptions {
    style: TableStyle;
    hasHeader: boolean;
    rowSeparators: boolean;
    align: Alignment;
    maxColumnWidth: number;
}

const segmenter = new Intl.Segmenter();
const PRINTABLE_ASCII = /^[\x20-\x7e]*$/;
const ZERO_WIDTH = /^[\p{Mn}\p{Me}\p{Cc}\p{Cf}ᅠ-ᇿ]$/u;
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}️|⃣/u;
// East Asian Wide and Fullwidth blocks.
const WIDE =
    /[ᄀ-ᅟ〈〉⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏ꥠ-꥿가-힣豈-﫿︐-︙︰-﹯＀-｠￠-￦\u{16fe0}-\u{18d8f}\u{1aff0}-\u{1b2ff}\u{1f200}-\u{1f2ff}\u{20000}-\u{3fffd}]/u;

function graphemes(value: string): string[] {
    return Array.from(segmenter.segment(value), (part) => part.segment);
}

function graphemeWidth(grapheme: string): number {
    if (EMOJI.test(grapheme)) return 2;

    let width = 0;
    for (const char of grapheme) {
        if (!ZERO_WIDTH.test(char)) width += WIDE.test(char) ? 2 : 1;
    }
    return width;
}

/** Columns the text takes in a monospace terminal. */
export function displayWidth(value: string): number {
    if (PRINTABLE_ASCII.test(value)) return value.length;
    return graphemes(value).reduce((total, grapheme) => total + graphemeWidth(grapheme), 0);
}

/** Drops the ruler lines of a pasted table and the empty cells outside its outer pipes. */
function cleanPipeRow(row: string[]): string[] | null {
    const isRuler =
        row.every((cell) => /^(:-+:?|-+:|-{3,})?$/.test(cell.trim())) && row.some((cell) => cell.includes('-'));
    if (isRuler) return null;
    if (row.length === 1 && /^\s*\+[-=+]+\+\s*$/.test(row[0])) return null;

    const bordered = row.length >= 3 && row[0].trim() === '' && row[row.length - 1].trim() === '';
    return bordered ? row.slice(1, -1) : row;
}

function parseWith(text: string, delimiter: ConcreteDelimiter): string[][] {
    const normalized = text.replace(/\r\n?/g, '\n');
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let inQuotes = false;

    const endRow = () => {
        row.push(cell);
        const cleaned = delimiter === '|' ? cleanPipeRow(row) : row;
        if (cleaned?.some((value) => value.trim() !== '')) rows.push(cleaned);
        row = [];
        cell = '';
    };

    for (let i = 0; i < normalized.length; i++) {
        const char = normalized[i];

        if (inQuotes) {
            if (char !== '"') {
                cell += char;
            } else if (normalized[i + 1] === '"') {
                cell += '"';
                i++;
            } else {
                inQuotes = false;
            }
        } else if (char === '"' && cell.trim() === '') {
            // As in RFC 4180, a quote only opens a quoted value at the start of a cell.
            inQuotes = true;
            cell = '';
        } else if (char === delimiter) {
            row.push(cell);
            cell = '';
        } else if (char === '\n') {
            endRow();
        } else {
            cell += char;
        }
    }

    endRow();
    return rows;
}

/** Prefers the delimiter that splits the most rows into the same number of cells. */
export function detectDelimiter(text: string): ConcreteDelimiter {
    const sample = text.slice(0, 20_000);
    let best: ConcreteDelimiter = ',';
    let bestConsistency = 0;
    let bestTotal = 0;

    for (const delimiter of ['\t', '|', ';', ','] as const) {
        const counts = parseWith(sample, delimiter)
            .slice(0, 20)
            .map((row) => row.length - 1);
        const frequency = new Map<number, number>();
        for (const count of counts) {
            if (count > 0) frequency.set(count, (frequency.get(count) ?? 0) + 1);
        }
        const consistency = Math.max(0, ...frequency.values()) / (counts.length || 1);
        const total = counts.reduce((sum, count) => sum + count, 0);

        if (consistency > bestConsistency || (consistency === bestConsistency && total > bestTotal)) {
            best = delimiter;
            bestConsistency = consistency;
            bestTotal = total;
        }
    }

    return best;
}

/** Parses delimited text into rows that all have the same number of cells. */
export function parseTable(text: string, delimiter: DelimiterOption, trimCells: boolean): string[][] {
    const rows = parseWith(text, delimiter === 'auto' ? detectDelimiter(text) : delimiter);
    // A loop, not Math.max(...rows), which overflows the stack on very large inputs.
    const columns = rows.reduce((most, row) => Math.max(most, row.length), 0);

    return rows.map((row) =>
        Array.from({ length: columns }, (_, index) => {
            const value = row[index] ?? '';
            return trimCells ? value.trim() : value;
        }),
    );
}

function wrapLine(line: string, width: number): string[] {
    if (displayWidth(line) <= width) return [line];

    const chars = graphemes(line);
    const wrapped: string[] = [];
    let start = 0;

    while (start < chars.length) {
        let end = start;
        let used = 0;
        let lastSpace = -1;

        while (end < chars.length && used + graphemeWidth(chars[end]) <= width) {
            if (end > start && /\s/.test(chars[end])) lastSpace = end;
            used += graphemeWidth(chars[end]);
            end++;
        }

        if (end < chars.length && !/\s/.test(chars[end]) && lastSpace > start) end = lastSpace;
        end = Math.max(end, start + 1);
        wrapped.push(chars.slice(start, end).join('').trimEnd());

        start = end;
        while (start < chars.length && /\s/.test(chars[start])) start++;
    }

    return wrapped;
}

function wrapCell(value: string, width: number): string[] {
    return value
        .replace(/\t/g, '    ')
        .split('\n')
        .flatMap((line) => wrapLine(line, width));
}

function isNumericCell(value: string): boolean {
    return /^[-+]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?%?$/.test(value.trim());
}

function getColumnAlignments(rows: string[][], options: TableOptions): ColumnAlignment[] {
    const { align, hasHeader } = options;
    const bodyRows = hasHeader ? rows.slice(1) : rows;

    return rows[0].map((_, columnIndex) => {
        if (align !== 'auto') return align;
        const values = bodyRows.map((row) => row[columnIndex]).filter((value) => value.trim() !== '');
        return values.length > 0 && values.every(isNumericCell) ? 'right' : 'left';
    });
}

function padCell(value: string, width: number, align: ColumnAlignment): string {
    const padding = Math.max(0, width - displayWidth(value));
    const left = align === 'right' ? padding : align === 'center' ? Math.floor(padding / 2) : 0;

    return `${' '.repeat(left)}${value}${' '.repeat(padding - left)}`;
}

function columnWidths(cells: string[][][], columns: number): number[] {
    const widths = Array.from({ length: columns }, () => 3);
    for (const row of cells) {
        row.forEach((lines, index) => {
            for (const line of lines) widths[index] = Math.max(widths[index], displayWidth(line));
        });
    }
    return widths;
}

function generateMarkdown(rows: string[][], alignments: ColumnAlignment[], hasHeader: boolean): string {
    const escaped = rows.map((row) =>
        row.map((cell) => cell.replace(/\|/g, '\\|').replace(/\n/g, '<br>').replace(/\t/g, '    ')),
    );
    // Markdown tables cannot exist without a header row, so an empty one stands in.
    const [header, ...body] = hasHeader ? escaped : [alignments.map(() => ''), ...escaped];
    const widths = columnWidths(
        [header, ...body].map((row) => row.map((cell) => [cell])),
        alignments.length,
    );
    const line = (cells: string[]) =>
        `| ${cells.map((cell, index) => padCell(cell, widths[index], alignments[index])).join(' | ')} |`;
    const ruler = alignments.map((align, index) => {
        const dashes = '-'.repeat(widths[index]);
        if (align === 'right') return `${dashes.slice(1)}:`;
        return align === 'center' ? `:${dashes.slice(2)}:` : dashes;
    });

    return [line(header), `| ${ruler.join(' | ')} |`, ...body.map(line)].join('\n');
}

const BORDERS = {
    ascii: { horizontal: '-', vertical: '|', top: '+++', middle: '+++', bottom: '+++' },
    unicode: { horizontal: '─', vertical: '│', top: '┌┬┐', middle: '├┼┤', bottom: '└┴┘' },
};

export function generateTable(rows: string[][], options: TableOptions): string {
    if (rows.length === 0 || rows[0].length === 0) return '';

    const alignments = getColumnAlignments(rows, options);
    if (options.style === 'markdown') return generateMarkdown(rows, alignments, options.hasHeader);

    const border = BORDERS[options.style];
    const wrapped = rows.map((row) => row.map((cell) => wrapCell(cell, options.maxColumnWidth)));
    const widths = columnWidths(wrapped, alignments.length);
    const separator = ([left, join, right]: string) => {
        const segments = widths.map((width) => border.horizontal.repeat(width + 2));
        return `${left}${segments.join(join)}${right}`;
    };

    const lines = [separator(border.top)];

    wrapped.forEach((row, rowIndex) => {
        const height = row.reduce((most, cell) => Math.max(most, cell.length), 1);

        for (let lineIndex = 0; lineIndex < height; lineIndex++) {
            const cells = row.map((cell, column) => padCell(cell[lineIndex] ?? '', widths[column], alignments[column]));
            lines.push(`${border.vertical} ${cells.join(` ${border.vertical} `)} ${border.vertical}`);
        }

        const isHeader = options.hasHeader && rowIndex === 0;
        if (rowIndex < rows.length - 1 && (isHeader || options.rowSeparators)) {
            lines.push(separator(border.middle));
        }
    });

    lines.push(separator(border.bottom));
    return lines.join('\n');
}
