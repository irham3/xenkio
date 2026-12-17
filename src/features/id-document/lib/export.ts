/** Field values as a two-row CSV: labels, then values. Starts with a byte order mark so Excel reads UTF-8. */
export function toCsv(fields: { label: string; value: string }[]): string {
    const cell = (text: string) => (/[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);
    const row = (cells: string[]) => cells.map(cell).join(',');
    return `﻿${row(fields.map((field) => field.label))}\r\n${row(fields.map((field) => field.value))}\r\n`;
}
