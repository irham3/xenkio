/**
 * Text from a document, escaped so that none of it can act as an HTML tag, a Markdown link or a code fence.
 * What comes after `text` is unknown, so a character at its end is escaped as if the rest completes it.
 */
export const plain = (text: string) =>
    text.replace(/\\(?=[^\sa-z0-9]|$)|<(?![\s\d=])|\](?=[(:*]|$)|`|~(?=~|$)/gi, '\\$&');

const cell = (text: string) => text.replace(/\s+/g, ' ').trim().replaceAll('|', '\\|');
const row = (cells: string[]) => `| ${cells.join(' | ')} |`;

/** A Markdown table with the first row as its header. Empty rows and columns are left out. */
export function markdownTable(rows: string[][]): string {
    const cells = rows.map((entry) => entry.map(cell)).filter((entry) => entry.some(Boolean));
    if (cells.length === 0) return '';
    const filled = new Set(cells.flatMap((entry) => entry.flatMap((text, column) => (text ? [column] : []))));
    const used = [...filled].sort((a, b) => a - b);
    const [header, ...body] = cells.map((entry) => used.map((column) => entry[column] ?? ''));
    return [row(header), `|${'---|'.repeat(used.length)}`, ...body.map(row)].join('\n');
}
