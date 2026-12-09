import { neutralizeFormula } from '../../data-verifier/lib/table';

/** A cell as the engine hands it over: its text form, or null for an empty (NULL) value. */
export type Cell = string | null;

export interface CsvOptions {
    delimiter: string;
    /** `minimal` quotes only fields that need it; `all` quotes every non-empty field. */
    quote: 'minimal' | 'all';
    lineEnding: '\n' | '\r\n';
    /** Prefix text a spreadsheet would run as a formula (=, +, -, @) with an apostrophe. */
    guardFormulas: boolean;
}

export function csvField(value: Cell, options: CsvOptions): string {
    if (value === null) return '';
    const text = options.guardFormulas ? neutralizeFormula(value) : value;
    const needsQuotes =
        options.quote === 'all' ||
        text.includes(options.delimiter) ||
        text.includes('"') ||
        text.includes('\n') ||
        text.includes('\r');
    return needsQuotes ? `"${text.replaceAll('"', '""')}"` : text;
}

export function csvRow(values: Cell[], options: CsvOptions): string {
    return values.map((value) => csvField(value, options)).join(options.delimiter) + options.lineEnding;
}

export type SqlDialect = 'postgres' | 'mysql' | 'sqlite';

/** How a column's values are written in SQL. */
export type ValueKind = 'number' | 'boolean' | 'text';

const NUMBER_TYPES =
    /^(TINYINT|SMALLINT|INTEGER|BIGINT|HUGEINT|UTINYINT|USMALLINT|UINTEGER|UBIGINT|UHUGEINT|FLOAT|DOUBLE|DECIMAL)/;

/** Value kind for a DuckDB column type such as `BIGINT` or `DECIMAL(18,3)`. */
export function valueKind(duckType: string): ValueKind {
    if (NUMBER_TYPES.test(duckType)) return 'number';
    if (duckType === 'BOOLEAN') return 'boolean';
    return 'text';
}

export function quoteIdentifier(name: string, dialect: SqlDialect): string {
    return dialect === 'mysql' ? `\`${name.replaceAll('`', '``')}\`` : `"${name.replaceAll('"', '""')}"`;
}

const SQL_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

// MySQL treats a backslash in a string as an escape unless NO_BACKSLASH_ESCAPES is set, so a value
// ending in "\" would swallow the closing quote. These are the characters mysql_real_escape_string escapes.
const MYSQL_ESCAPES: Record<string, string> = {
    '\0': '\\0',
    '\n': '\\n',
    '\r': '\\r',
    '\\': '\\\\',
    "'": "\\'",
    '"': '\\"',
    '\x1a': '\\Z',
};

function stringLiteral(text: string, dialect: SqlDialect): string {
    if (dialect === 'mysql') return `'${text.replace(/[\0\n\r\\'"\x1a]/g, (char) => MYSQL_ESCAPES[char])}'`;
    // PostgreSQL text cannot hold a NUL byte and SQLite ends the literal at one, so it is dropped.
    return `'${text.replaceAll('\0', '').replaceAll("'", "''")}'`;
}

/**
 * One value as a SQL literal. Numbers and booleans are only written bare when they look like one;
 * anything else becomes a quoted string, so no cell can end the literal and add its own SQL.
 */
export function sqlLiteral(value: Cell, kind: ValueKind, dialect: SqlDialect): string {
    if (value === null) return 'NULL';
    if (kind === 'number' && SQL_NUMBER.test(value)) return value;
    if (kind === 'boolean') {
        const lower = value.toLowerCase();
        if (lower === 'true') return dialect === 'sqlite' ? '1' : 'TRUE';
        if (lower === 'false') return dialect === 'sqlite' ? '0' : 'FALSE';
    }
    return stringLiteral(value, dialect);
}

export interface SqlColumn {
    name: string;
    duckType: string;
}

function dialectType(duckType: string, dialect: SqlDialect): string {
    const decimal = /^DECIMAL\((\d+),\s*(\d+)\)$/.exec(duckType);
    if (decimal) return dialect === 'sqlite' ? 'NUMERIC' : `DECIMAL(${decimal[1]},${decimal[2]})`;
    if (/^(TINYINT|SMALLINT|INTEGER|UTINYINT|USMALLINT)$/.test(duckType)) return 'INTEGER';
    if (/^(BIGINT|UINTEGER|UBIGINT|HUGEINT|UHUGEINT)$/.test(duckType))
        return dialect === 'sqlite' ? 'INTEGER' : 'BIGINT';
    if (/^(FLOAT|DOUBLE)$/.test(duckType)) {
        return { postgres: 'DOUBLE PRECISION', mysql: 'DOUBLE', sqlite: 'REAL' }[dialect];
    }
    if (duckType === 'BOOLEAN') return dialect === 'sqlite' ? 'INTEGER' : 'BOOLEAN';
    if (duckType === 'DATE') return dialect === 'sqlite' ? 'TEXT' : 'DATE';
    if (duckType.startsWith('TIMESTAMP')) {
        return { postgres: 'TIMESTAMP', mysql: 'DATETIME', sqlite: 'TEXT' }[dialect];
    }
    return 'TEXT';
}

export function createTableStatement(table: string, columns: SqlColumn[], dialect: SqlDialect): string {
    const lines = columns.map(
        (column) => `    ${quoteIdentifier(column.name, dialect)} ${dialectType(column.duckType, dialect)}`,
    );
    return `CREATE TABLE ${quoteIdentifier(table, dialect)} (\n${lines.join(',\n')}\n);\n`;
}

/** One multi-row INSERT for `rows`; callers split large tables into batches. */
export function insertStatement(table: string, columns: SqlColumn[], rows: Cell[][], dialect: SqlDialect): string {
    const kinds = columns.map((column) => valueKind(column.duckType));
    const names = columns.map((column) => quoteIdentifier(column.name, dialect)).join(', ');
    const values = rows.map(
        (row) => `(${row.map((value, index) => sqlLiteral(value, kinds[index], dialect)).join(', ')})`,
    );
    return `INSERT INTO ${quoteIdentifier(table, dialect)} (${names}) VALUES\n${values.join(',\n')};\n`;
}

function markdownCell(value: Cell): string {
    if (value === null) return '';
    // Cells come from files written by others; escape HTML so a renderer that allows it shows the text.
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('\\', '\\\\')
        .replaceAll('|', '\\|')
        .replace(/\r\n|\r|\n/g, '<br>');
}

export function markdownRow(values: Cell[]): string {
    return `| ${values.map(markdownCell).join(' | ')} |\n`;
}

export function markdownHeader(names: string[]): string {
    return markdownRow(names) + `|${names.map(() => ' --- ').join('|')}|\n`;
}
