import { csvRow, type CsvOptions } from '@/features/csv-editor/lib/writers';
import type { Rows } from './client';

const OPTIONS: CsvOptions = { delimiter: ',', quote: 'minimal', lineEnding: '\r\n', guardFormulas: true };

export const toCsv = ({ columns, rows }: Rows): string =>
    [columns, ...rows].map((row) => csvRow(row, OPTIONS)).join('');
