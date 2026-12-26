import type { Element } from 'domhandler';
import { DomUtils, parseDocument } from 'htmlparser2';
import type JSZip from 'jszip';
import { htmlToMarkdown } from './html-markdown';
import { markdownTable, plain } from './table';

/** A table past this many cells is no use to a reader, and a small file can claim billions. */
const MAX_CELLS = 5_000_000;

export async function wordToMarkdown(data: Uint8Array): Promise<string> {
    const { default: mammoth } = await import('mammoth');
    const { value } = await mammoth.convertToHtml(
        { buffer: Buffer.from(data) },
        { convertImage: mammoth.images.imgElement(async () => ({ src: '' })) },
    );
    return htmlToMarkdown(value);
}

/** Excel, OpenDocument and CSV files. Cells read as they are shown, with their number format. */
export async function sheetsToMarkdown(data: Uint8Array | string): Promise<string> {
    const { read, utils } = await import('xlsx');
    // Text stays as written: "007" is not 7.
    const book = typeof data === 'string' ? read(data, { type: 'string', raw: true }) : read(data, { type: 'array' });
    const sheets = book.SheetNames.map((name) => {
        // The range a sheet declares may be far larger than what it holds, so only its cells count.
        const cells = Object.entries(book.Sheets[name]).flatMap(([address, cell]) => {
            const text = address.startsWith('!') ? '' : plain(utils.format_cell(cell));
            return text ? [{ ...utils.decode_cell(address), text }] : [];
        });
        const columns = [...new Set(cells.map(({ c }) => c))].sort((x, y) => x - y);
        const places = new Map(columns.map((column, place) => [column, place]));
        const rows = new Map<number, string[]>();
        for (const { r, c, text } of cells) {
            const row = rows.get(r) ?? [];
            row[places.get(c) ?? 0] = text;
            rows.set(r, row);
        }
        if (rows.size * columns.length > MAX_CELLS) throw new Error(`The sheet "${name}" is too large to read.`);
        const ordered = [...rows].sort(([x], [y]) => x - y).map(([, row]) => Array.from(row, (text) => text ?? ''));
        return { name, table: markdownTable(ordered) };
    }).filter(({ table }) => table);
    if (typeof data === 'string') return sheets[0]?.table ?? '';
    return sheets.map(({ name, table }) => `## ${plain(name)}\n\n${table}`).join('\n\n');
}

const find = (name: string, node: Element) => DomUtils.getElementsByTagName(name, node, true);

/** The paragraphs of a shape or table cell. */
const paragraphs = (node: Element) =>
    find('a:p', node)
        .map((paragraph) =>
            find('a:t', paragraph)
                .map((run) => DomUtils.textContent(run))
                .join('')
                .trim(),
        )
        .filter(Boolean)
        .map(plain);

function slideToMarkdown(xml: string): string {
    const slide = parseDocument(xml, { xmlMode: true });
    const parts = DomUtils.getElementsByTagName((name) => name === 'p:sp' || name === 'a:tbl', slide, true);
    return parts
        .flatMap((part) => {
            if (part.name === 'a:tbl') {
                const rows = find('a:tr', part).map((row) =>
                    find('a:tc', row).map((cell) => paragraphs(cell).join(' ')),
                );
                return [markdownTable(rows)];
            }
            const lines = paragraphs(part);
            const isTitle = find('p:ph', part).some(({ attribs }) => /^(?:ctrT|t)itle$/.test(attribs.type ?? ''));
            if (isTitle && lines.length) return [`## ${lines.join(' ')}`];
            return [lines.length > 1 ? lines.map((line) => `- ${line}`).join('\n') : lines.join('')];
        })
        .filter(Boolean)
        .join('\n\n');
}

/** Slides in the order they are shown, which their file names do not tell. */
async function slidePaths(zip: JSZip): Promise<string[]> {
    const read = async (path: string) =>
        parseDocument((await zip.file(path)?.async('string')) ?? '', { xmlMode: true });
    const [presentation, relations] = await Promise.all([
        read('ppt/presentation.xml'),
        read('ppt/_rels/presentation.xml.rels'),
    ]);
    const targets = new Map(
        DomUtils.getElementsByTagName('Relationship', relations, true).map(({ attribs }) => [
            attribs.Id,
            attribs.Target,
        ]),
    );
    const paths = DomUtils.getElementsByTagName('p:sldId', presentation, true).flatMap(({ attribs }) => {
        const target = targets.get(attribs['r:id']);
        return target ? [target.startsWith('/') ? target.slice(1) : `ppt/${target}`] : [];
    });
    return [...new Set(paths)];
}

/** Markdown for each slide that has text. */
export async function slidesToMarkdown(zip: JSZip): Promise<{ number: number; markdown: string }[]> {
    const slides: { number: number; markdown: string }[] = [];
    for (const [index, path] of (await slidePaths(zip)).entries()) {
        const markdown = slideToMarkdown((await zip.file(path)?.async('string')) ?? '');
        if (markdown) slides.push({ number: index + 1, markdown });
    }
    return slides;
}
