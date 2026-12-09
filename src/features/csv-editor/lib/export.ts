import type { Engine } from './engine';
import { ident, str } from './sql-text';
import { textColumns, type TableInfo } from './studio';
import {
    createTableStatement,
    csvRow,
    insertStatement,
    markdownHeader,
    markdownRow,
    type CsvOptions,
    type SqlDialect,
} from './writers';

export type ExportFormat = 'csv' | 'tsv' | 'json' | 'ndjson' | 'parquet' | 'sql' | 'markdown' | 'xlsx';

export const EXPORT_FORMATS: { value: ExportFormat; label: string; extension: string; mime: string }[] = [
    { value: 'csv', label: 'CSV', extension: 'csv', mime: 'text/csv' },
    {
        value: 'xlsx',
        label: 'Excel (XLSX)',
        extension: 'xlsx',
        mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    },
    { value: 'tsv', label: 'TSV', extension: 'tsv', mime: 'text/tab-separated-values' },
    { value: 'json', label: 'JSON', extension: 'json', mime: 'application/json' },
    { value: 'ndjson', label: 'NDJSON', extension: 'ndjson', mime: 'application/x-ndjson' },
    { value: 'parquet', label: 'Parquet', extension: 'parquet', mime: 'application/vnd.apache.parquet' },
    { value: 'sql', label: 'SQL INSERT', extension: 'sql', mime: 'application/sql' },
    { value: 'markdown', label: 'Markdown table', extension: 'md', mime: 'text/markdown' },
];

export interface ExportSettings {
    csv: CsvOptions & { bom: boolean };
    sql: { dialect: SqlDialect; createTable: boolean };
    /** Export only the rows the grid shows, in its order. */
    view: { where: string; orderBy: string } | null;
}

/** Statements per INSERT; large enough to load fast, small enough for any server's packet limit. */
const ROWS_PER_INSERT = 500;
/** Markdown is for reading; past this many rows the file stops being useful. */
export const MARKDOWN_ROW_LIMIT = 5000;

export async function exportTable(
    engine: Engine,
    table: TableInfo,
    format: ExportFormat,
    settings: ExportSettings,
    onRows: (done: number) => void,
): Promise<Blob> {
    const meta = EXPORT_FORMATS.find((entry) => entry.value === format);
    if (!meta) throw new Error(`Unknown format ${format}`);
    const view = settings.view ?? { where: '', orderBy: ' ORDER BY rowid' };
    const select = (list: string, limit = '') =>
        `SELECT ${list} FROM ${ident(table.name)}${view.where}${view.orderBy}${limit}`;

    if (format === 'json' || format === 'ndjson' || format === 'parquet' || format === 'xlsx') {
        const file = `export_${Date.now()}.${meta.extension}`;
        const options = {
            json: 'FORMAT json, ARRAY true',
            ndjson: 'FORMAT json',
            parquet: 'FORMAT parquet, COMPRESSION zstd',
            xlsx: 'FORMAT xlsx, HEADER true',
        }[format];
        const columns = table.columns.map((column) => ident(column.name)).join(', ');
        if (format === 'xlsx') await engine.useExtension('excel');
        await engine.run(`COPY (${select(columns)}) TO ${str(file)} (${options})`);
        try {
            const bytes = await engine.readFile(file);
            onRows(table.rows);
            return new Blob([bytes.slice()], { type: meta.mime });
        } finally {
            await engine.dropFile(file);
        }
    }

    const parts: BlobPart[] = [];
    let done = 0;
    const names = table.columns.map((column) => column.name);
    if (format === 'csv' || format === 'tsv') {
        const options: CsvOptions = format === 'tsv' ? { ...settings.csv, delimiter: '\t' } : settings.csv;
        if (format === 'csv' && settings.csv.bom) parts.push('﻿');
        parts.push(csvRow(names, { ...options, guardFormulas: false }));
        await engine.stream(select(textColumns(table)), (rows) => {
            parts.push(rows.map((row) => csvRow(row, options)).join(''));
            done += rows.length;
            onRows(done);
        });
    } else if (format === 'markdown') {
        parts.push(markdownHeader(names));
        await engine.stream(select(textColumns(table), ` LIMIT ${MARKDOWN_ROW_LIMIT}`), (rows) => {
            parts.push(rows.map(markdownRow).join(''));
            done += rows.length;
            onRows(done);
        });
    } else {
        const columns = table.columns.map((column) => ({ name: column.name, duckType: column.type }));
        if (settings.sql.createTable) parts.push(createTableStatement(table.name, columns, settings.sql.dialect), '\n');
        let pending: (string | null)[][] = [];
        const flush = () => {
            if (pending.length > 0) parts.push(insertStatement(table.name, columns, pending, settings.sql.dialect));
            pending = [];
        };
        await engine.stream(select(textColumns(table)), (rows) => {
            for (const row of rows) {
                pending.push(row);
                if (pending.length === ROWS_PER_INSERT) flush();
            }
            done += rows.length;
            onRows(done);
        });
        flush();
    }
    return new Blob(parts, { type: `${meta.mime};charset=utf-8` });
}
