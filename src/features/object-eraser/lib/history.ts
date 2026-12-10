import { MAX_UNDO_PIXELS } from '../constants';
import type { Box, Stroke } from '../types';

/** The pixels one erase replaced, to undo and redo it. */
export interface Patch {
    box: Box;
    before: ImageData;
    after: ImageData;
}

export type Entry = { type: 'stroke'; stroke: Stroke } | { type: 'erase'; patches: Patch[] };

export interface History {
    done: Entry[];
    undone: Entry[];
}

export const EMPTY_HISTORY: History = { done: [], undone: [] };

const patchPixels = (entry: Entry) =>
    entry.type === 'erase' ? entry.patches.reduce((sum, p) => sum + p.box.width * p.box.height, 0) : 0;

/** Adds an entry, forgetting the oldest ones once their saved pixels pass `budget`. The new one always stays. */
export function push({ done }: History, entry: Entry, budget = MAX_UNDO_PIXELS): History {
    const next = [...done, entry];
    let held = next.reduce((sum, e) => sum + patchPixels(e), 0);
    while (held > budget && next.length > 1) held -= patchPixels(next.shift()!);
    return { done: next, undone: [] };
}

/** Strokes painted since the last erase: the area that will be erased next. */
export function pendingStrokes({ done }: History): Stroke[] {
    const start = done.findLastIndex((entry) => entry.type === 'erase') + 1;
    return done.slice(start).flatMap((entry) => (entry.type === 'stroke' ? [entry.stroke] : []));
}

export const clearPending = (history: History): History => ({
    done: history.done.slice(0, history.done.length - pendingStrokes(history).length),
    undone: [],
});

export const hasErased = ({ done }: History) => done.some((entry) => entry.type === 'erase');
