import { describe, expect, it } from 'vitest';
import { HISTORY_LIMIT, commit, createHistory, redo, undo } from './history';

describe('history', () => {
    it('undoes and redoes, and a new step clears redo', () => {
        let history = commit(commit(createHistory(1), 2), 3);
        history = undo(undo(history));
        expect(history.present).toBe(1);
        history = redo(history);
        expect(history.present).toBe(2);
        history = commit(history, 9);
        expect(history.future).toEqual([]);
        expect(redo(history)).toBe(history);
        expect(undo(createHistory(0))).toEqual(createHistory(0));
    });

    it('ignores unchanged steps and keeps a bounded past', () => {
        const state = [1];
        const history = createHistory(state);
        expect(commit(history, state)).toBe(history);
        let long = createHistory(0);
        for (let i = 1; i <= HISTORY_LIMIT + 20; i++) long = commit(long, i);
        expect(long.past).toHaveLength(HISTORY_LIMIT);
    });
});
