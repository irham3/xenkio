import type { CellObject, WorkSheet } from 'xlsx';
import { decodeText, excelNumberToText, serializeRows } from './table';

export type ImportedSheet = { name: string; text: string };

export type ImportedFile = {
    sheets: ImportedSheet[];
    /** CSV, TSV and spreadsheet files, whose first row is normally a header */
    isTabular: boolean;
};

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_SHEET_CELLS = 2_000_000;
const SPREADSHEET = /\.(xlsx|xlsm|xlsb|xls|ods)$/i;

export const ACCEPTED_FILES = '.csv,.tsv,.txt,.xlsx,.xlsm,.xlsb,.xls,.ods';

async function readSpreadsheet(buffer: ArrayBuffer): Promise<ImportedSheet[]> {
    const XLSX = await import('xlsx');
    const workbook = XLSX.read(buffer, { type: 'array', cellNF: true });
    const date1904 = workbook.Workbook?.WBProps?.date1904 ?? false;

    const toText = (cell: CellObject): string => {
        if (cell.t === 'n' && typeof cell.v === 'number') {
            return excelNumberToText(cell.v, typeof cell.z === 'string' ? cell.z : 'General', cell.w, date1904);
        }
        if (cell.t === 'b') return cell.v ? 'TRUE' : 'FALSE';
        if (cell.t === 'e' || cell.t === 'd') return cell.w ?? String(cell.v ?? '');
        return String(cell.v ?? '');
    };

    // Walk the stored cells, not the declared range, which can span millions of empty cells.
    const toDelimitedText = (sheet: WorkSheet): string => {
        const cells = Object.keys(sheet)
            .filter((address) => !address.startsWith('!'))
            .map((address) => {
                const cell: CellObject = sheet[address];
                return { ...XLSX.utils.decode_cell(address), text: toText(cell) };
            })
            .filter((cell) => cell.text !== '');
        if (cells.length === 0) return '';

        const firstColumn = cells.reduce((min, cell) => Math.min(min, cell.c), Infinity);
        const width = cells.reduce((max, cell) => Math.max(max, cell.c), 0) - firstColumn + 1;
        const rowNumbers = Array.from(new Set(cells.map((cell) => cell.r))).sort((a, b) => a - b);
        if (width * rowNumbers.length > MAX_SHEET_CELLS)
            throw new Error('This sheet is too large to open in the browser.');

        const rowIndex = new Map(rowNumbers.map((row, index) => [row, index]));
        const matrix = rowNumbers.map(() => Array<string>(width).fill(''));
        for (const cell of cells) {
            const row = rowIndex.get(cell.r);
            if (row !== undefined) matrix[row][cell.c - firstColumn] = cell.text;
        }
        return serializeRows(matrix, '\t');
    };

    return workbook.SheetNames.map((name) => ({ name, text: toDelimitedText(workbook.Sheets[name]) })).filter(
        (sheet) => sheet.text,
    );
}

export async function readTableFile(file: File): Promise<ImportedFile> {
    if (file.size > MAX_FILE_BYTES) throw new Error('File is larger than 20 MB.');
    const buffer = await file.arrayBuffer();

    if (SPREADSHEET.test(file.name)) {
        const sheets = await readSpreadsheet(buffer);
        if (sheets.length === 0) throw new Error('The workbook has no data.');
        return { sheets, isTabular: true };
    }

    const text = decodeText(buffer);
    if (text.includes('\u0000')) throw new Error('This is not a text, CSV or spreadsheet file.');
    if (!text.trim()) throw new Error('The file is empty.');
    return { sheets: [{ name: file.name, text }], isTabular: /\.(csv|tsv)$/i.test(file.name) };
}
