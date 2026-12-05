import { splitCells } from './parse';

// ── Helpers ────────────────────────────────────────────────────────────────

export function fmt(n: number, d = 4): string {
    if (!Number.isFinite(n)) return Number.isNaN(n) ? '—' : n > 0 ? '∞' : '-∞';
    // Small values such as p = 1e-12 must not read as 0.0000.
    return n !== 0 && Math.abs(n) < 10 ** -d ? n.toExponential(d) : n.toFixed(d);
}

/** Cells of pasted text for the form view; text that cannot be read is shown as typed. */
export function readCells(text: string): string[][] {
    try {
        return splitCells(text);
    } catch {
        return text.split('\n').map((line) => line.split('\t'));
    }
}

/** Rows for a two-column form: from two lists, or from two columns in the first field. */
export function pairRows(first: string, second: string): string[][] {
    if (second.trim() === '') return readCells(first);
    const a = readCells(first).flat();
    const b = readCells(second).flat();
    return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i] ?? '', b[i] ?? '']);
}

export type InputMode = 'paste' | 'form';
