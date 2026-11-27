import { parseJson, stringifyJson, type JsonEntry, type JsonNode } from '../../json-formatter/lib/json-parse';

export type Delimiter = ',' | ';' | '\t' | '|';

export interface ConvertOptions {
    delimiter: Delimiter;
    flatten: boolean;
    escapeFormulas: boolean;
}

export interface CsvTable {
    headers: string[];
    rows: string[][];
}

// Column used for array items that are not objects, e.g. [1, 2, 3].
const VALUE_COLUMN = 'value';

// Spreadsheets run cells starting with these characters as formulas (CSV injection).
const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^[+-]?\d+(?:\.\d+)?$/;

function escapeFormula(text: string): string {
    return FORMULA_START.test(text) && !PLAIN_NUMBER.test(text) ? `'${text}` : text;
}

/** Builds headers and unescaped cell values. Numbers keep their exact source digits. */
export function generateCsvData(json: string, options: ConvertOptions): CsvTable {
    const root = parseJson(json);
    const items = root.kind === 'array' ? root.items : [root];
    const sanitize = (text: string) => (options.escapeFormulas ? escapeFormula(text) : text);

    const toCell = (node: JsonNode): string => {
        if (node.kind === 'string') return sanitize(String(JSON.parse(node.raw)));
        if (node.kind === 'number') return node.raw;
        if (node.kind === 'literal') return node.raw === 'null' ? '' : node.raw;
        return stringifyJson(node, '');
    };

    const addEntries = (entries: JsonEntry[], prefix: string, cells: Map<string, string>): void => {
        for (const { key, value } of entries) {
            const path = prefix + key;
            if (options.flatten && value.kind === 'object' && value.entries.length > 0) {
                addEntries(value.entries, `${path}.`, cells);
                continue;
            }
            // {"a.b": 1, "a": {"b": 2}} must not overwrite one value with the other.
            let column = path;
            for (let suffix = 2; cells.has(column); suffix++) column = `${path}_${suffix}`;
            cells.set(column, toCell(value));
        }
    };

    const records = items.map((item) => {
        const cells = new Map<string, string>();
        if (item.kind === 'object') addEntries(item.entries, '', cells);
        else cells.set(VALUE_COLUMN, toCell(item));
        return cells;
    });

    const columns = new Set<string>();
    for (const record of records) {
        for (const column of record.keys()) columns.add(column);
    }
    if (columns.size === 0) return { headers: [], rows: [] };

    const keys = Array.from(columns);
    return {
        headers: keys.map(sanitize),
        rows: records.map((record) => keys.map((key) => record.get(key) ?? '')),
    };
}

/** Serializes a table following RFC 4180 quoting. */
export function toCsv({ headers, rows }: CsvTable, delimiter: Delimiter): string {
    if (headers.length === 0) return '';

    const quote = (cell: string): string => {
        // A lone empty cell is quoted so the row is not read as a blank line.
        const needsQuotes = cell.includes(delimiter) || /["\r\n]/.test(cell) || (cell === '' && headers.length === 1);
        return needsQuotes ? `"${cell.replace(/"/g, '""')}"` : cell;
    };

    return [headers, ...rows].map((row) => row.map(quote).join(delimiter)).join('\n');
}
