/** A list of states with a cursor, so edits can be undone and redone. */
export interface History<T> {
    states: T[];
    index: number;
}

export const startHistory = <T>(state: T): History<T> => ({ states: [state], index: 0 });

export const currentState = <T>(history: History<T>): T => history.states[history.index];

/**
 * Adds `state` after the current one, dropping any redo states. The oldest states are dropped while the total
 * `sizeOf` is over `budget`, but the current state always stays.
 */
export function pushState<T>(history: History<T>, state: T, sizeOf: (state: T) => number, budget: number): History<T> {
    const states = [...history.states.slice(0, history.index + 1), state];
    let total = states.reduce((sum, item) => sum + sizeOf(item), 0);
    while (states.length > 1 && total > budget) total -= sizeOf(states.shift() as T);
    return { states, index: states.length - 1 };
}

export const canUndo = <T>(history: History<T>) => history.index > 0;
export const canRedo = <T>(history: History<T>) => history.index < history.states.length - 1;

export const undo = <T>(history: History<T>): History<T> =>
    canUndo(history) ? { ...history, index: history.index - 1 } : history;

export const redo = <T>(history: History<T>): History<T> =>
    canRedo(history) ? { ...history, index: history.index + 1 } : history;
