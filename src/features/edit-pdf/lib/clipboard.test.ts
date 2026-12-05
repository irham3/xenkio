import { describe, expect, it } from 'vitest';
import { bounds, cloneItems } from './clipboard';
import type { EditItem } from '../types';

const text = (id: string, x: number): EditItem => ({
    id,
    kind: 'text',
    pageIndex: 0,
    text: 'a',
    size: 10,
    color: '#000000',
    family: 'sans',
    bold: false,
    italic: false,
    cover: { x, y: 0, width: 10, height: 10, fill: '#ffffff' },
    source: 'run',
    box: { x, y: 10, width: 20, height: 12, rotation: 0 },
});

describe('clipboard', () => {
    it('copies with new ids, moved, without the cover', () => {
        const [copy] = cloneItems([text('a', 50)], 3, { width: 600, height: 800 }, 12, 12);
        expect(copy.id).not.toBe('a');
        expect(copy.pageIndex).toBe(3);
        expect(copy.box.x).toBe(62);
        expect(copy.kind === 'text' && copy.cover).toBeUndefined();
    });

    it('measures the group', () => {
        expect(bounds([text('a', 10), text('b', 100)])).toMatchObject({ x: 10, width: 110 });
    });
});
