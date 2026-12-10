import { describe, expect, it } from 'vitest';
import type { Box } from '../types';
import { commit, emptyHistory, redo, setFound, undo } from './history';

const drawn: Box = { id: 'drawn-1', rect: { x: 0, y: 0, width: 5, height: 5 }, found: null, on: true };
const found: Box = { ...drawn, id: 'found-0', found: { kind: 'email', text: 'a@b.co' }, on: false };

describe('box history', () => {
    it('undoes and redoes, keeping what the text reader found', () => {
        const history = setFound(commit(emptyHistory, [drawn]), [found]);
        const back = undo(history);
        expect(back.boxes).toEqual([found]);
        expect(redo(back).boxes).toEqual([drawn, found]);
        expect(undo(back)).toBe(back);
    });
});
