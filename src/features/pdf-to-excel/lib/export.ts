import type { WorkSheet } from 'xlsx';
import type { Grid } from './tables';

// Only plain numbers: "1.234" and "1,234" mean different things in different places, and a leading zero is an ID.
const PLAIN_NUMBER = /^-?(0|[1-9]\d{0,14})(\.\d+)?$/;
// A spreadsheet would run these as formulas when it opens a CSV.
const FORMULA_START = /^[=+\-@\t\r]/;
// Figures such as "-12", "+1,250.50" or "-3%" are safe; anything else after a sign could be a formula.
const SIGNED_FIGURE = /^[+-]\d+([.,]\d+)*%?$/;

export const toCell = (text: string): string | number => (PLAIN_NUMBER.test(text) ? Number(text) : text);

export const toCsvText = (text: string): string =>
    FORMULA_START.test(text) && !SIGNED_FIGURE.test(text) ? `'${text}` : text;

/** A CSV keeps the text as printed; a workbook gets real numbers that still show their decimals. */
async function sheetOf(grid: Grid, csv: boolean): Promise<WorkSheet> {
    const { utils } = await import('xlsx');
    const sheet = utils.aoa_to_sheet(
        grid.rows.map((row) =>
            row.map((text) => {
                if (csv) return toCsvText(text);
                return toCell(text);
            }),
        ),
    );
    grid.rows.forEach((row, r) =>
        row.forEach((text, c) => {
            const cell = sheet[utils.encode_cell({ r, c })];
            const decimals = text.split('.')[1]?.length;
            if (!csv && cell?.t === 'n' && decimals) cell.z = `0.${'0'.repeat(decimals)}`;
        }),
    );
    sheet['!merges'] = grid.merges.map(({ row, from, to }) => ({ s: { r: row, c: from }, e: { r: row, c: to } }));
    sheet['!cols'] = grid.rows[0]?.map((_, column) => ({
        wch: Math.min(60, Math.max(8, ...grid.rows.map((row) => row[column].length + 1))),
    }));
    return sheet;
}

/** One sheet per table. */
export async function toXlsx(grids: Grid[]): Promise<Blob> {
    const { utils, write } = await import('xlsx');
    const book = utils.book_new();
    for (const [index, grid] of grids.entries()) {
        utils.book_append_sheet(book, await sheetOf(grid, false), `Table ${index + 1}`);
    }
    return new Blob([write(book, { type: 'array', bookType: 'xlsx' })], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
}

export async function toCsv(grid: Grid): Promise<Blob> {
    const { utils } = await import('xlsx');
    // The mark at the start tells Excel the file is UTF-8.
    return new Blob(['﻿', utils.sheet_to_csv(await sheetOf(grid, true))], { type: 'text/csv;charset=utf-8' });
}
