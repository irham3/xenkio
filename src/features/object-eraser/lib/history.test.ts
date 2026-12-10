import { describe, expect, it } from 'vitest';
import { clearPending, EMPTY_HISTORY, pendingStrokes, push, type Entry } from './history';

const stroke = (radius: number): Entry => ({ type: 'stroke', stroke: { points: [{ x: 0, y: 0 }], radius } });

describe('history', () => {
    it('treats only the paint after the last erase as pending, and gets it back when the erase is undone', () => {
        const erased = [stroke(1), { type: 'erase', patches: [] } satisfies Entry].reduce(
            (h, e) => push(h, e),
            EMPTY_HISTORY,
        );
        const painted = push(erased, stroke(2));
        expect(pendingStrokes(painted).map((s) => s.radius)).toEqual([2]);
        expect(clearPending(painted).done).toHaveLength(2);
        expect(pendingStrokes({ done: erased.done.slice(0, -1), undone: [] }).map((s) => s.radius)).toEqual([1]);
    });
});
