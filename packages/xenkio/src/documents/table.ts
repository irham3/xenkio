const cell = (text: string) => text.replace(/\s+/g, ' ').trim().replaceAll('|', '\\|');
const row = (cells: string[]) => `| ${cells.join(' | ')} |`;

/** A Markdown table with the first row as its header. Empty rows and columns are left out. */
export function markdownTable(rows: string[][]): string {
    const cells = rows.map((entry) => entry.map(cell)).filter((entry) => entry.some(Boolean));
    if (cells.length === 0) return '';
    const width = Math.max(...cells.map((entry) => entry.length));
    const used = Array.from({ length: width }, (_, column) => column).filter((column) =>
        cells.some((entry) => entry[column]),
    );
    const [header, ...body] = cells.map((entry) => used.map((column) => entry[column] ?? ''));
    return [row(header), `|${'---|'.repeat(used.length)}`, ...body.map(row)].join('\n');
}
