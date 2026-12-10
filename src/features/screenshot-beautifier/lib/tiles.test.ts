import { describe, expect, it } from 'vitest';
import type { Box } from '../types';
import { mergeBoxes, TILE, tilesFor } from './tiles';

describe('tilesFor', () => {
    it('covers a picture of any size with bounded, overlapping tiles', () => {
        expect(tilesFor(1100, 640)).toEqual([{ x: 0, y: 0, width: 1100, height: 640 }]);
        const tiles = tilesFor(1200, 30_000);
        expect(tiles.every((tile) => tile.height <= TILE && tile.width === 1200)).toBe(true);
        expect(tiles.at(-1)).toMatchObject({ y: 28_000, height: TILE });
        for (let i = 1; i < tiles.length; i++) expect(tiles[i].y).toBeLessThan(tiles[i - 1].y + TILE - 100);
    });
});

describe('mergeBoxes', () => {
    it('joins two readings of the same thing and keeps separate things apart', () => {
        const box = (x: number, text: string): Box => ({
            id: 'found-0',
            rect: { x, y: 0, width: 100, height: 20 },
            found: { kind: 'secret', text },
            on: false,
        });
        const merged = mergeBoxes([box(0, 'abc'), box(20, 'abcdef'), box(500, 'zzz')]);
        expect(merged.map((b) => [b.id, b.rect.x, b.rect.width, b.found?.text])).toEqual([
            ['found-0', 0, 120, 'abcdef'],
            ['found-1', 500, 100, 'zzz'],
        ]);
    });
});
