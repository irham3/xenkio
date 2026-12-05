// Review state transitions. Keep free of runtime imports so review.check.mjs can load it directly.
import type { DataCheckerState, DataRow } from '../types';

const HISTORY_LIMIT = 20;

type RowPatch = Partial<Pick<DataRow, 'status' | 'comment' | 'value' | 'cells'>>;

export function updateRows(
    state: DataCheckerState,
    matches: (row: DataRow, index: number) => boolean,
    patch: RowPatch,
): DataCheckerState {
    const previous = state.rows.filter(matches);
    if (previous.length === 0) return state;
    return {
        ...state,
        rows: state.rows.map((row, index) => (matches(row, index) ? { ...row, ...patch } : row)),
        history: [...state.history, previous].slice(-HISTORY_LIMIT),
    };
}

/** Reverts the last action as a whole, keeping the time already spent on each row. */
export function undoLast(state: DataCheckerState): DataCheckerState {
    const last = state.history.at(-1);
    if (!last) return state;
    const previous = new Map(last.map((row) => [row.id, row]));
    return {
        ...state,
        rows: state.rows.map((row) => {
            const before = previous.get(row.id);
            return before ? { ...before, timeSpentMs: row.timeSpentMs } : row;
        }),
        currentIndex: last[0].index,
        history: state.history.slice(0, -1),
    };
}

/** The next unchecked row, wrapping around; otherwise simply the following row. */
export function nextIndexAfter(rows: DataRow[], current: number): number {
    const isOpen = (row: DataRow) => row.status === 'unchecked';
    const later = rows.findIndex((row, index) => index > current && isOpen(row));
    if (later !== -1) return later;
    const any = rows.findIndex(isOpen);
    return any !== -1 ? any : Math.min(current + 1, rows.length - 1);
}

export function exportMatrix({ headers, rows }: Pick<DataCheckerState, 'headers' | 'rows'>): string[][] {
    return [
        [...(headers ?? ['Data']), 'Status', 'Comment', 'Time Spent (ms)'],
        ...rows.map((row) => [
            ...(row.cells ?? [row.value]),
            row.status,
            row.comment,
            String(Math.round(row.timeSpentMs ?? 0)),
        ]),
    ];
}

/** Flags email addresses and web links inside an item that do not look complete. */
export function formatWarning(value: string): string | null {
    for (const raw of value.split(/[\s,;|<>()"']+/)) {
        const token = raw.replace(/[.:]+$/, '');
        if (/^(https?:\/\/|www\.)/i.test(token)) {
            const host = token.replace(/^(https?:\/\/)?(www\.)?/i, '');
            if (!/^(localhost|\[|[^\s/?#]+\.[^\s/?#.]{2,}([:/?#]|$))/i.test(host)) return 'Possible invalid URL';
        } else if (token.indexOf('@') > 0 && !/^[^@]+@[^@]+\.[^@.]{2,}$/.test(token)) {
            return 'Possible invalid email address';
        }
    }
    return null;
}
