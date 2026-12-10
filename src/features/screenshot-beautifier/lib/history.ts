import type { Box } from '../types';

/** The boxes of one screenshot, with what they were before each change by hand. */
export interface History {
    boxes: Box[];
    past: Box[][];
    future: Box[][];
}

export const emptyHistory: History = { boxes: [], past: [], future: [] };

/** A change that undo can take back. */
export const commit = (history: History, boxes: Box[]): History => ({
    boxes,
    past: [...history.past, history.boxes],
    future: [],
});

export function undo(history: History): History {
    const before = history.past.at(-1);
    if (!before) return history;
    return { boxes: before, past: history.past.slice(0, -1), future: [history.boxes, ...history.future] };
}

export function redo(history: History): History {
    const [next, ...future] = history.future;
    if (!next) return history;
    return { boxes: next, past: [...history.past, history.boxes], future };
}

/** Replaces what the text reader found, in every step, so undo never loses a finding. */
export function setFound(history: History, found: Box[]): History {
    const apply = (boxes: Box[]) => [...boxes.filter((box) => !box.found), ...found];
    return { boxes: apply(history.boxes), past: history.past.map(apply), future: history.future.map(apply) };
}
