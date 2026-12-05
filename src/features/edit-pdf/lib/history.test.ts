import { describe, expect, it } from 'vitest';
import { commit, createHistory, redo, undo } from './history';

describe('history', () => {
    it('undoes and redoes whole steps', () => {
        let h = createHistory(0);
        h = commit(h, 1);
        h = commit(h, 2);
        expect(undo(h).present).toBe(1);
        expect(redo(undo(h)).present).toBe(2);
        expect(commit(undo(h), 5).future).toEqual([]);
    });

    it('joins quick edits with the same key into one step', () => {
        let h = createHistory('');
        h = commit(h, 'a', 'text', 1000);
        h = commit(h, 'ab', 'text', 1200);
        h = commit(h, 'abc', 'text', 3000);
        expect(h.past).toEqual(['', 'ab']);
        expect(undo(undo(h)).present).toBe('');
    });
});
