import { describe, expect, it } from 'vitest';
import type { EditItem } from '../types';
import { withoutCoveredItems } from './redact';

const box = (x: number, y: number) => ({ x, y, width: 50, height: 20, rotation: 0 });
const note = (id: string, x: number, y: number, page = 0): EditItem => ({
    id,
    kind: 'note',
    pageIndex: page,
    text: '',
    box: box(x, y),
});
const redaction = (id: string, x: number, y: number, page = 0): EditItem => ({
    id,
    kind: 'shape',
    pageIndex: page,
    fill: '#000000',
    multiply: false,
    redact: true,
    box: box(x, y),
});

describe('withoutCoveredItems', () => {
    it('drops edits under a redaction, keeps ones above it, beside it or on another page', () => {
        const kept = withoutCoveredItems([
            note('under', 10, 10),
            note('beside', 200, 10),
            note('other-page', 10, 10, 1),
            redaction('box', 20, 15),
            note('above', 10, 10),
        ]);
        expect(kept.map((i) => i.id)).toEqual(['beside', 'other-page', 'box', 'above']);
    });
});
