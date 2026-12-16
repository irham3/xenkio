import type { Engine } from './engine';
import { SNAPSHOT_PREFIX } from './history';
import { inferType, type InferredType } from './infer-type';
import { isMeasure, isNumeric, isTemporal, isText, type Column } from './operations';
import { containsPattern, filterCondition, ident, str } from './sql-text';

export interface TableInfo {
    name: string;
    rows: number;
    columns: Column[];
}

export type SourceFormat = 'csv' | 'json' | 'parquet' | 'xlsx';

export interface ReadOptions {
    /** Empty for auto-detect. */
    delimiter: string;
    header: 'auto' | 'yes' | 'no';
    encoding: 'utf-8' | 'latin-1' | 'utf-16';
}

export const DEFAULT_READ: ReadOptions = { delimiter: '', header: 'auto', encoding: 'utf-8' };

export interface SourceFile {
    /** Name the file is registered under in DuckDB. */
    path: string;
    fileName: string;
    size: number;
    format: SourceFormat;
    read: ReadOptions;
    /** Worksheet of an XLSX file; the first when absent. */
    sheet?: string;
    /** What DuckDB detected, shown next to the table. */
    detected?: string;
}

export const ACCEPTED_EXTENSIONS = ['.csv', '.tsv', '.txt', '.json', '.ndjson', '.jsonl', '.parquet', '.xlsx'];

export function formatOf(fileName: string): SourceFormat | null {
    const extension = fileName.toLowerCase().split('.').pop() ?? '';
    if (['csv', 'tsv', 'txt', 'tab'].includes(extension)) return 'csv';
    if (['json', 'ndjson', 'jsonl'].includes(extension)) return 'json';
    if (extension === 'parquet') return 'parquet';
    if (extension === 'xlsx') return 'xlsx';
    return null;
}

/** A .tsv file is split on tabs even when its values hold more commas than it has columns. */
export function readOptionsFor(fileName: string): ReadOptions {
    return /\.(tsv|tab)$/i.test(fileName) ? { ...DEFAULT_READ, delimiter: '\t' } : DEFAULT_READ;
}

/** Worksheet names of an XLSX file, in workbook order. */
export async function sheetNames(file: Blob): Promise<string[]> {
    const { read } = await import('xlsx');
    return read(await file.arrayBuffer(), { bookSheets: true }).SheetNames;
}

function readerSql(source: SourceFile, extra: string[] = []): string {
    const path = str(source.path);
    if (source.format === 'parquet') return `read_parquet(${path})`;
    if (source.format === 'json') return `read_json_auto(${path})`;
    if (source.format === 'xlsx') {
        // The first row is the header, and an empty row does not end the sheet.
        const options = ['header = true', 'stop_at_empty = false', ...extra];
        if (source.sheet !== undefined) options.push(`sheet = ${str(source.sheet)}`);
        return `read_xlsx(${path}, ${options.join(', ')})`;
    }
    const options = [`encoding = ${str(source.read.encoding)}`];
    if (source.read.delimiter) options.push(`delim = ${str(source.read.delimiter)}`);
    if (source.read.header !== 'auto') options.push(`header = ${source.read.header === 'yes'}`);
    return `read_csv(${path}, ${[...options, ...extra].join(', ')})`;
}

/** Tolerates rows with a different number of fields. Used after a strict read fails. */
const LENIENT = ['strict_mode = false', 'null_padding = true', 'ignore_errors = true'];

/** Whole parts of 16 digits or more do not fit a floating-point number exactly. */
const LONG_NUMBER = str('[+-]?[0-9]{16,}([.][0-9]*)?');

/**
 * Reads again, as text, the columns whose long numbers were rounded to floating point, so account
 * and order numbers are exported with every digit.
 */
async function keepLongNumbers(engine: Engine, source: SourceFile, name: string, extra: string[]): Promise<void> {
    const doubles = await engine.rows<{ column_name: string }>(
        `SELECT column_name FROM duckdb_columns() WHERE table_name = ${str(name)} AND data_type = 'DOUBLE'`,
    );
    if (doubles.length === 0) return;
    const checks = doubles.map(
        ({ column_name }, i) => `bool_or(regexp_full_match(trim(${ident(column_name)}), ${LONG_NUMBER})) AS c${i}`,
    );
    const text = readerSql(source, [...new Set([...extra, 'all_varchar = true', 'ignore_errors = true'])]);
    const [found] = await engine.rows<Record<string, boolean | null>>(`SELECT ${checks.join(', ')} FROM ${text}`);
    const long = doubles.filter((_, i) => found?.[`c${i}`]);
    if (long.length === 0) return;
    const types = long.map(({ column_name }) => `${str(column_name)}: 'VARCHAR'`).join(', ');
    const typed = readerSql(source, [...extra, `types = {${types}}`]);
    await engine.run(`CREATE OR REPLACE TABLE ${ident(name)} AS SELECT * FROM ${typed}`);
}

/** Loads `source` into table `name`. Returns a note when rows had to be read leniently. */
export async function loadTable(engine: Engine, source: SourceFile, name: string): Promise<string | null> {
    if (source.format === 'xlsx') await engine.useExtension('excel');
    try {
        await engine.run(`CREATE OR REPLACE TABLE ${ident(name)} AS SELECT * FROM ${readerSql(source)}`);
        if (source.format === 'csv') await keepLongNumbers(engine, source, name, []);
        return null;
    } catch (error) {
        // Column types come from the first rows; a later row of another type is only readable as text.
        if (source.format === 'xlsx') {
            const text = readerSql(source, ['all_varchar = true']);
            await engine.run(`CREATE OR REPLACE TABLE ${ident(name)} AS SELECT * FROM ${text}`);
            return null;
        }
        if (source.format !== 'csv' || !(error instanceof Error) || !/CSV|sniff|column/i.test(error.message))
            throw error;
        await engine.run(`CREATE OR REPLACE TABLE ${ident(name)} AS SELECT * FROM ${readerSql(source, LENIENT)}`);
        await keepLongNumbers(engine, source, name, LENIENT);
        return 'Some lines did not match the header. They were padded with empty cells or skipped.';
    }
}

const DELIMITER_NAMES: Record<string, string> = { ',': 'comma', ';': 'semicolon', '\t': 'tab', '|': 'pipe' };

/** What DuckDB's CSV sniffer found, in words. */
export async function describeCsv(engine: Engine, source: SourceFile): Promise<string | undefined> {
    try {
        const [found] = await engine.rows<{ Delimiter: string; HasHeader: boolean }>(
            `SELECT Delimiter, HasHeader FROM sniff_csv(${str(source.path)}, encoding = ${str(source.read.encoding)}${source.read.delimiter ? `, delim = ${str(source.read.delimiter)}` : ''})`,
            'main',
        );
        if (!found) return undefined;
        const delimiter = DELIMITER_NAMES[found.Delimiter] ?? `"${found.Delimiter}"`;
        return `${delimiter} separated, ${found.HasHeader ? 'header row' : 'no header row'}`;
    } catch {
        return undefined;
    }
}

export async function listTables(engine: Engine): Promise<TableInfo[]> {
    const columns = await engine.rows<{ table_name: string; column_name: string; data_type: string }>(
        `SELECT table_name, column_name, data_type FROM duckdb_columns() WHERE schema_name = 'main' AND NOT internal AND NOT starts_with(table_name, '${SNAPSHOT_PREFIX}') ORDER BY table_name, column_index`,
    );
    const names = [...new Set(columns.map((column) => column.table_name))];
    if (names.length === 0) return [];
    const counts = await engine.rows<{ name: string; rows: number }>(
        names
            .map((name) => `SELECT ${str(name)} AS name, count(*)::DOUBLE AS rows FROM ${ident(name)}`)
            .join(' UNION ALL '),
    );
    return names.map((name) => ({
        name,
        rows: counts.find((count) => count.name === name)?.rows ?? 0,
        columns: columns
            .filter((column) => column.table_name === name)
            .map((column) => ({ name: column.column_name, type: column.data_type })),
    }));
}

export interface ViewState {
    sort: { column: string; direction: 'asc' | 'desc' } | null;
    filters: Record<string, string>;
    search: string;
}

export const EMPTY_VIEW: ViewState = { sort: null, filters: {}, search: '' };

/** WHERE and ORDER BY for the grid, also used to export what the grid shows. */
export function viewClauses(table: TableInfo, view: ViewState): { where: string; orderBy: string } {
    const conditions: string[] = [];
    for (const column of table.columns) {
        const condition = filterCondition(column.name, view.filters[column.name] ?? '', isNumeric(column));
        if (condition) conditions.push(condition);
    }
    if (view.search.trim() !== '' && table.columns.length > 0) {
        const pattern = containsPattern(view.search.trim());
        conditions.push(
            `(${table.columns.map((column) => `CAST(${ident(column.name)} AS VARCHAR) ILIKE ${pattern} ESCAPE '\\'`).join(' OR ')})`,
        );
    }
    const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
    const sort = view.sort && table.columns.some((column) => column.name === view.sort?.column) ? view.sort : null;
    const orderBy = sort
        ? ` ORDER BY ${ident(sort.column)} ${sort.direction === 'asc' ? 'ASC' : 'DESC'} NULLS LAST, rowid`
        : ' ORDER BY rowid';
    return { where, orderBy };
}

export const textColumns = (table: TableInfo) =>
    table.columns.map((column) => `CAST(${ident(column.name)} AS VARCHAR) AS ${ident(column.name)}`).join(', ');

export interface ColumnProfile {
    name: string;
    type: string;
    count: number;
    nulls: number;
    distinct: number;
    min: string | null;
    max: string | null;
    mean: number | null;
    top: { value: string | null; count: number }[];
    histogram: number[];
    suggestion?: { type: InferredType; failed: number; examples: string[] };
}

interface SummaryRow {
    column_name: string;
    column_type: string;
    min: string | null;
    max: string | null;
    approx_unique: number;
    avg: string | null;
    count: number;
}

const BINS = 24;

/** Type, empty cells, distinct values, range, mean, top values and a histogram for every column. */
export async function profileTable(
    engine: Engine,
    table: TableInfo,
    onColumn: (profiles: ColumnProfile[]) => void,
    signal: AbortSignal,
): Promise<void> {
    const from = ident(table.name);
    const summary = await engine.rows<SummaryRow>(`SUMMARIZE ${from}`);
    const profiles: ColumnProfile[] = [];
    for (const row of summary) {
        if (signal.aborted) return;
        const column = table.columns.find((entry) => entry.name === row.column_name);
        if (!column) continue;
        const name = ident(column.name);
        const top = await engine.rows<{ value: string | null; n: number }>(
            `SELECT CAST(${name} AS VARCHAR) AS value, count(*)::DOUBLE AS n FROM ${from} GROUP BY 1 ORDER BY n DESC, value LIMIT 5`,
        );
        const [{ filled }] = await engine.rows<{ filled: number }>(
            `SELECT count(${name})::DOUBLE AS filled FROM ${from}`,
        );
        let histogram: number[] = [];
        if (isNumeric(column) || isTemporal(column)) {
            const value = isTemporal(column) ? `epoch(${name})` : `CAST(${name} AS DOUBLE)`;
            const bins = await engine.rows<{ b: number; n: number }>(
                `WITH r AS (SELECT min(${value}) AS lo, max(${value}) AS hi FROM ${from})
                 SELECT least(${BINS - 1}, floor((${value} - lo) / nullif(hi - lo, 0) * ${BINS}))::INTEGER AS b, count(*)::DOUBLE AS n
                 FROM ${from}, r WHERE ${name} IS NOT NULL GROUP BY b ORDER BY b`,
            );
            histogram = Array.from({ length: BINS }, (_, index) => bins.find((bin) => (bin.b ?? 0) === index)?.n ?? 0);
        }
        const count = Number(row.count);
        const profile: ColumnProfile = {
            name: column.name,
            type: column.type,
            count,
            nulls: count - filled,
            distinct: Number(row.approx_unique),
            min: row.min,
            max: row.max,
            mean: isNumeric(column) && row.avg !== null ? Number(row.avg) : null,
            top: top.map((entry) => ({ value: entry.value, count: entry.n })),
            histogram,
        };
        if (isText(column)) profile.suggestion = await suggestType(engine, table.name, column.name);
        profiles.push(profile);
        onColumn([...profiles]);
    }
}

/** For a text column that mostly holds numbers or dates, the type it could have and what would be lost. */
async function suggestType(engine: Engine, table: string, column: string): Promise<ColumnProfile['suggestion']> {
    const name = ident(column);
    const sample = await engine.rows<{ v: string }>(
        `SELECT DISTINCT ${name} AS v FROM ${ident(table)} WHERE ${name} IS NOT NULL LIMIT 2000`,
    );
    const guess = inferType(sample.map((row) => row.v));
    if (guess.type === 'VARCHAR') return undefined;
    const [{ lost }] = await engine.rows<{ lost: number }>(
        `SELECT count(*)::DOUBLE AS lost FROM ${ident(table)} WHERE nullif(trim(${name}), '') IS NOT NULL AND TRY_CAST(trim(${name}) AS ${guess.type}) IS NULL`,
    );
    return { type: guess.type, failed: lost, examples: guess.failed.slice(0, 3) };
}

/** Example queries built from the loaded tables, so the SQL tab starts with something that runs. */
export function exampleQueries(tables: TableInfo[]): { label: string; sql: string }[] {
    const [first, second] = tables.filter((table) => table.name !== 'result');
    if (!first) return [];
    const from = ident(first.name);
    const text = first.columns.find(isText);
    const number = first.columns.find(isMeasure);
    const examples = [{ label: 'First 100 rows', sql: `SELECT *\nFROM ${from}\nLIMIT 100;` }];
    if (text && number) {
        examples.push({
            label: `Total ${number.name} by ${text.name}`,
            sql: `SELECT ${ident(text.name)}, count(*) AS rows, sum(${ident(number.name)}) AS total\nFROM ${from}\nGROUP BY ALL\nORDER BY total DESC;`,
        });
    } else if (text) {
        examples.push({
            label: `Rows per ${text.name}`,
            sql: `SELECT ${ident(text.name)}, count(*) AS rows\nFROM ${from}\nGROUP BY ALL\nORDER BY rows DESC;`,
        });
    }
    examples.push({ label: 'Column summary', sql: `SUMMARIZE ${from};` });
    if (second) {
        const shared = first.columns.find((column) =>
            second.columns.some((other) => other.name.toLowerCase() === column.name.toLowerCase()),
        );
        if (shared) {
            examples.push({
                label: `Join ${first.name} and ${second.name}`,
                sql: `SELECT *\nFROM ${from} AS a\nJOIN ${ident(second.name)} AS b USING (${ident(shared.name)})\nLIMIT 100;`,
            });
        }
    }
    return examples;
}
