// Turns typed or pasted text into numbers without ever dropping or inventing values.

const THOUSANDS = /^[+-]?[1-9]\d{0,2},\d{3}$/;
const DECIMAL_COMMA = /^[+-]?\d*,\d+$/;

const isNumeric = (cell: string) => cell !== '' && Number.isFinite(Number(cell));

/**
 * Rows of trimmed cells. Tabs or semicolons (spreadsheet paste) separate cells and then a
 * comma is a decimal mark; otherwise commas and spaces separate values.
 * Blank lines, trailing blank cells and a header row of labels are removed.
 */
export function splitCells(text: string): string[][] {
    const isTable = /[\t;]/.test(text);
    let rows = text
        .split(/\r\n|\r|\n/)
        .filter((line) => line.trim() !== '')
        .map((line) => {
            const cells = isTable
                ? line.split(/[\t;]/).map((c) => c.trim())
                : line.trim().split(/\s*,\s*|\s+/);
            while (cells.length > 0 && cells[cells.length - 1] === '') cells.pop();
            return cells;
        })
        .filter((cells) => cells.length > 0);

    if (isTable) {
        const withComma = rows.flat().filter((c) => DECIMAL_COMMA.test(c));
        if (withComma.length > 0 && withComma.every((c) => THOUSANDS.test(c))) {
            throw new Error(
                `"${withComma[0]}" is ambiguous. Use . for decimals and remove thousands separators.`,
            );
        }
        rows = rows.map((r) => r.map((c) => (DECIMAL_COMMA.test(c) ? c.replace(',', '.') : c)));
    }

    const [header, ...body] = rows;
    // Labels start with a letter; a half-typed number such as "-" is not a header.
    const hasHeader =
        body.length > 0 && header.every((c) => c === '' || (/^\p{L}/u.test(c) && !isNumeric(c)));
    return hasHeader ? body : rows;
}

/** Like splitCells, with blank cells as null. Throws on anything that is not a number. */
function parseGrid(text: string): (number | null)[][] {
    return splitCells(text).map((row, i) =>
        row.map((cell) => {
            if (cell === '') return null;
            if (!isNumeric(cell)) {
                throw new Error(`"${cell}" is not a number (data row ${i + 1}).`);
            }
            return Number(cell);
        }),
    );
}

const present = (values: (number | null)[]) => values.filter((v): v is number => v !== null);

function columnsOf(grid: (number | null)[][]): (number | null)[][] {
    const width = Math.max(0, ...grid.map((r) => r.length));
    return Array.from({ length: width }, (_, i) => grid.map((r) => r[i] ?? null));
}

/** All values of one sample, in reading order. */
export function parseNumbers(text: string): number[] {
    return present(parseGrid(text).flat());
}

/** A list where position matters, so a gap is an error. */
export function parseList(text: string): number[] {
    const values = parseGrid(text).flat();
    const gap = values.indexOf(null);
    if (gap !== -1) throw new Error(`Value ${gap + 1} is missing.`);
    return present(values);
}

/** One group per column; groups may have different sizes. */
export function parseGroups(text: string): number[][] {
    return columnsOf(parseGrid(text))
        .map(present)
        .filter((group) => group.length > 0);
}

/** Two independent samples: from two fields, or from two columns in the first one. */
export function parseTwoGroups(first: string, second: string): [number[], number[]] {
    if (second.trim() !== '') return [parseNumbers(first), parseNumbers(second)];
    const groups = parseGroups(first);
    if (groups.length !== 2) throw new Error('Enter data for both Group 1 and Group 2.');
    return [groups[0], groups[1]];
}

/** Matched pairs: from two fields of equal length, or two columns in the first one. */
export function parsePairs(first: string, second: string): [number[], number[]] {
    if (second.trim() !== '') {
        const a = parseList(first);
        const b = parseList(second);
        if (a.length !== b.length) {
            throw new Error(`Both columns need the same number of values (${a.length} and ${b.length}).`);
        }
        return [a, b];
    }
    const a: number[] = [];
    const b: number[] = [];
    parseGrid(first).forEach((row, i) => {
        const [x, y] = row;
        if (row.length !== 2 || x === null || y === null) {
            throw new Error(`Data row ${i + 1} needs exactly two values.`);
        }
        a.push(x);
        b.push(y);
    });
    return [a, b];
}

/** A contingency table; entirely empty columns are ignored. */
export function parseTable(text: string): number[][] {
    const columns = columnsOf(parseGrid(text)).filter((c) => present(c).length > 0);
    if (columns.length === 0) throw new Error('The table needs at least 2 rows and 2 columns.');
    return columns[0].map((_, row) =>
        columns.map((column) => {
            const value = column[row];
            if (value === null) throw new Error(`The table has an empty cell in row ${row + 1}.`);
            return value;
        }),
    );
}

/** A single numeric setting such as μ₀ or σ. */
export function parseSetting(text: string, name: string, positive = false): number {
    const clean = text.trim().replace(',', '.');
    if (!isNumeric(clean) || (positive && Number(clean) <= 0)) {
        throw new Error(`${name} must be a number${positive ? ' greater than 0' : ''}.`);
    }
    return Number(clean);
}
