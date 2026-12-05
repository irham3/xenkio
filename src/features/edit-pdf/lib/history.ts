/** Undo and redo for a value that is replaced as a whole. */
export interface History<T> {
    past: T[];
    present: T;
    future: T[];
    /** Edits with the same key in quick succession share one undo step (typing, dragging). */
    key?: string;
    at: number;
}

const LIMIT = 100;
const WINDOW_MS = 800;

export const createHistory = <T>(present: T): History<T> => ({ past: [], present, future: [], at: 0 });

export function commit<T>(h: History<T>, next: T, key?: string, now = Date.now()): History<T> {
    if (next === h.present) return h;
    const merge = key !== undefined && key === h.key && now - h.at < WINDOW_MS;
    return {
        past: merge ? h.past : [...h.past, h.present].slice(-LIMIT),
        present: next,
        future: [],
        key,
        at: now,
    };
}

export function undo<T>(h: History<T>): History<T> {
    if (h.past.length === 0) return h;
    return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], at: 0 };
}

export function redo<T>(h: History<T>): History<T> {
    if (h.future.length === 0) return h;
    return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), at: 0 };
}
