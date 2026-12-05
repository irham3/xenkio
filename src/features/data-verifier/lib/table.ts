// Delimited-text parsing and export shared by data-verifier, data-checker and instant-visualizer.
// Keep free of runtime imports so table.check.mjs can load it directly.

export type Delimiter = ',' | ';' | '\t' | '|';

export type Table = {
    headers: string[];
    rows: Record<string, string>[];
    /** Data rows whose cell count differed from the header row */
    raggedRows: number;
};

function readQuoted(text: string, start: number, delimiter: Delimiter): { value: string; end: number } | null {
    let value = '';
    let from = start + 1;
    for (;;) {
        const quote = text.indexOf('"', from);
        if (quote < 0) return null;
        value += text.slice(from, quote);
        if (text[quote + 1] === '"') {
            value += '"';
            from = quote + 2;
            continue;
        }
        let end = quote + 1;
        while (text[end] === ' ') end++;
        const next = text[end];
        const closes = next === undefined || next === delimiter || next === '\n' || next === '\r';
        return closes ? { value, end } : null;
    }
}

export function detectDelimiter(text: string): Delimiter {
    const counts: Record<Delimiter, number> = { '\t': 0, ';': 0, ',': 0, '|': 0 };
    let quoted = false;
    let seen = false;
    for (const char of text) {
        if (char === '"') quoted = !quoted;
        else if (!quoted && (char === '\n' || char === '\r')) {
            if (seen) break;
            continue;
        } else if (!quoted && (char === '\t' || char === ';' || char === ',' || char === '|')) counts[char]++;
        if (char !== ' ') seen = true;
    }
    // A tab never appears by accident in pasted spreadsheet data, so it wins outright.
    if (counts['\t'] > 0) return '\t';
    const candidates: Delimiter[] = [';', ',', '|'];
    const best = candidates.reduce((a, b) => (counts[b] > counts[a] ? b : a));
    return counts[best] > 0 ? best : '\t';
}

/** RFC 4180 style parser. A quote that does not wrap a whole field is kept as a normal character. */
export function parseDelimited(input: string, delimiter?: Delimiter): string[][] {
    let text = input.replace(/^﻿/, '');
    const hint = /^sep=([,;|\t])\r?\n/i.exec(text);
    if (hint) text = text.slice(hint[0].length);
    const hinted = hint?.[1];
    const separator: Delimiter =
        delimiter ??
        (hinted === ',' || hinted === ';' || hinted === '|' || hinted === '\t' ? hinted : detectDelimiter(text));

    const rows: string[][] = [];
    let row: string[] = [];
    let field = '';
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char === '"' && field.trim() === '') {
            const quoted = readQuoted(text, i, separator);
            if (quoted) {
                field = quoted.value;
                i = quoted.end - 1;
                // An empty quoted field at the very end must still count as a field.
                if (quoted.end >= text.length) {
                    row.push(field);
                    rows.push(row);
                    return rows;
                }
                continue;
            }
        }
        if (char === separator) {
            row.push(field);
            field = '';
        } else if (char === '\n' || char === '\r') {
            if (char === '\r' && text[i + 1] === '\n') i++;
            row.push(field);
            rows.push(row);
            row = [];
            field = '';
        } else {
            field += char;
        }
    }
    if (field !== '' || row.length > 0) {
        row.push(field);
        rows.push(row);
    }
    return rows;
}

const isBlank = (cell: string | undefined) => !cell || cell.trim() === '';

/** First non-blank row is the header. Empty and duplicate headers get unique names; no cell is dropped. */
export function toTable(matrix: string[][]): Table {
    const filled = matrix.filter((cells) => !cells.every(isBlank));
    if (filled.length === 0) return { headers: [], rows: [], raggedRows: 0 };
    const [head, ...body] = filled;

    const usedWidth = (cells: string[]) => {
        let width = cells.length;
        while (width > 0 && isBlank(cells[width - 1])) width--;
        return width;
    };
    const width = filled.reduce((max, cells) => Math.max(max, usedWidth(cells)), 0);

    const taken = new Set<string>();
    const headers = Array.from({ length: width }, (_, index) => {
        const base = head[index]?.trim() || `Column ${index + 1}`;
        let name = base;
        for (let n = 2; taken.has(name); n++) name = `${base} (${n})`;
        taken.add(name);
        return name;
    });

    const rows = body.map((cells) => Object.fromEntries(headers.map((header, i) => [header, cells[i] ?? ''])));
    const raggedRows = body.filter((cells) => cells.length !== head.length).length;
    return { headers, rows, raggedRows };
}

export function parseTable(text: string): Table {
    return toTable(parseDelimited(text));
}

export const FORMULA_START = /^[=+\-@\t\r\n＝＋－＠]/;
const PLAIN_NUMBER = /^[+-]?\s?(?:\p{Sc}|Rp)?\s?\d[\d.,\s]*(?:[eE][+-]?\d+)?\s?%?$/u;

/** Prefixes text a spreadsheet would run as a formula; numbers such as -42 stay untouched. */
export function neutralizeFormula(value: string): string {
    return value.length > 1 && FORMULA_START.test(value) && !PLAIN_NUMBER.test(value) ? `'${value}` : value;
}

function quoteCell(value: string): string {
    return /[",;|\t\r\n]|^ | $/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Quoting only, for text that is parsed again by this tool. */
export function serializeRows(matrix: string[][], delimiter: Delimiter): string {
    return matrix.map((cells) => cells.map(quoteCell).join(delimiter)).join('\r\n');
}

/** For files and clipboard content that will be opened in a spreadsheet. */
export function toSpreadsheetText(matrix: string[][], delimiter: Delimiter = ','): string {
    return serializeRows(
        matrix.map((cells) => cells.map(neutralizeFormula)),
        delimiter,
    );
}

/** UTF-8 or UTF-16 by BOM, falling back to Windows-1252 (the usual "CSV" from older Excel). */
export function decodeText(buffer: ArrayBuffer): string {
    const [first, second] = new Uint8Array(buffer, 0, Math.min(2, buffer.byteLength));
    if (first === 0xff && second === 0xfe) return new TextDecoder('utf-16le').decode(buffer);
    if (first === 0xfe && second === 0xff) return new TextDecoder('utf-16be').decode(buffer);
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch {
        return new TextDecoder('windows-1252').decode(buffer);
    }
}

function isDateFormat(format: string): boolean {
    if (/\[(h+|m+|s+)\]/i.test(format)) return false; // elapsed time is a duration
    return /[ymdhs]/i.test(format.replace(/"[^"]*"|\[[^\]]*\]|[\\_*]./g, ''));
}

/** Text for a numeric spreadsheet cell: ISO dates, zero padding kept, no scientific notation for long IDs. */
export function excelNumberToText(
    value: number,
    format: string,
    displayed: string | undefined,
    date1904 = false,
): string {
    if (/^0{2,}$/.test(format) && displayed) return displayed;
    if (!isDateFormat(format) || value < 0 || value > 2958465) return String(Number(value.toPrecision(15)));
    const serial = value >= 1 && date1904 ? value + 1462 : value;
    const [date, time] = new Date(Math.round((serial - 25569) * 86400) * 1000).toISOString().slice(0, 19).split('T');
    if (value < 1) return time;
    return time === '00:00:00' ? date : `${date} ${time}`;
}
