/** Reading and writing Jupyter's notebook format (nbformat 4). Fields this tool does not use are kept. */

export interface Output {
    output_type: string;
    name?: string;
    text?: string | string[];
    data?: Record<string, unknown>;
    traceback?: string[];
    ename?: string;
    evalue?: string;
    [key: string]: unknown;
}

export interface Cell {
    /** For React and for addressing a cell; not written out. */
    key: string;
    type: 'code' | 'markdown' | 'raw';
    source: string;
    outputs: Output[];
    executionCount: number | null;
    original: Record<string, unknown>;
}

export interface Notebook {
    cells: Cell[];
    original: Record<string, unknown>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

export const joinText = (value: unknown): string =>
    Array.isArray(value) ? value.join('') : typeof value === 'string' ? value : '';

export function newCell(type: Cell['type'], source = ''): Cell {
    return { key: crypto.randomUUID(), type, source, outputs: [], executionCount: null, original: {} };
}

export const newNotebook = (cells: Cell[]): Notebook => ({
    cells,
    original: {
        nbformat: 4,
        nbformat_minor: 5,
        metadata: { kernelspec: { name: 'python3', display_name: 'Python 3' }, language_info: { name: 'python' } },
    },
});

export function parseNotebook(text: string): Notebook {
    let parsed: unknown;
    try {
        parsed = JSON.parse(text);
    } catch {
        throw new Error('This file is not a notebook: it is not valid JSON.');
    }
    if (!isRecord(parsed) || parsed.nbformat !== 4 || !Array.isArray(parsed.cells)) {
        throw new Error('Only notebooks in format 4 can be opened. Jupyter converts older ones when it saves them.');
    }
    const cells = parsed.cells.filter(isRecord).map((original): Cell => {
        const type = original.cell_type === 'code' || original.cell_type === 'markdown' ? original.cell_type : 'raw';
        const outputs = Array.isArray(original.outputs) ? original.outputs.filter(isRecord) : [];
        return {
            ...newCell(type, joinText(original.source)),
            outputs: outputs as Output[],
            executionCount: typeof original.execution_count === 'number' ? original.execution_count : null,
            original,
        };
    });
    return { cells, original: parsed };
}

const toLines = (source: string): string[] => source.match(/[^\n]*\n|[^\n]+$/g) ?? [];

export function serializeNotebook({ cells, original }: Notebook): string {
    const needsIds = Number(original.nbformat_minor) >= 5;
    const written = cells.map((cell) => {
        const saved: Record<string, unknown> = { metadata: {}, ...cell.original };
        saved.cell_type = cell.type;
        saved.source = toLines(cell.source);
        if (needsIds) saved.id ??= cell.key;
        if (cell.type === 'code') {
            saved.outputs = cell.outputs;
            saved.execution_count = cell.executionCount;
        }
        return saved;
    });
    return `${JSON.stringify({ ...original, cells: written }, null, 1)}\n`;
}

/** Adds one output, joining it to the one before when both are the same stream. */
export function appendOutput(outputs: Output[], next: Output): Output[] {
    const last = outputs.at(-1);
    if (next.output_type === 'stream' && last?.output_type === 'stream' && last.name === next.name) {
        return [...outputs.slice(0, -1), { ...last, text: joinText(last.text) + joinText(next.text) }];
    }
    return [...outputs, next];
}

/** Points a Markdown cell's `attachment:` images at the data stored in the cell. */
export function inlineAttachments({ source, original }: Cell): string {
    const attachments = isRecord(original.attachments) ? original.attachments : {};
    return source.replace(/\(attachment:([^)\s]+)\)/g, (whole, name: string) => {
        const bundle = attachments[name];
        const [mime, data] = isRecord(bundle) ? (Object.entries(bundle)[0] ?? []) : [];
        return mime ? `(data:${mime};base64,${joinText(data)})` : whole;
    });
}

// Colour codes Jupyter leaves in tracebacks.
export const stripAnsi = (text: string): string => text.replace(/\u001b\[[0-9;]*m/g, '');

/** The text Enter adds: a new line indented like the current one, one step more after a colon. */
export function newLineAt(source: string, position: number): string {
    const line = source.slice(source.lastIndexOf('\n', position - 1) + 1, position);
    const indent = /^ */.exec(line)?.[0] ?? '';
    return `\n${indent}${line.trimEnd().endsWith(':') ? '    ' : ''}`;
}
