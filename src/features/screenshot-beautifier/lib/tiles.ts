import { union } from '@/features/redact-pdf/lib/geometry';
import type { Box, Rect } from '../types';

/** One OCR pass reads at most this many pixels per side, so any picture size works. */
export const TILE = 2000;
/** Neighbouring tiles share this much, so a word or line cut by one edge is whole in the next. */
const OVERLAP_X = 600;
const OVERLAP_Y = 200;

function spans(length: number, overlap: number): [number, number][] {
    if (length <= TILE) return [[0, length]];
    const found: [number, number][] = [];
    for (let start = 0; start + TILE < length; start += TILE - overlap) found.push([start, TILE]);
    found.push([length - TILE, TILE]);
    return found;
}

export function tilesFor(width: number, height: number): Rect[] {
    return spans(height, OVERLAP_Y).flatMap(([y, tall]) =>
        spans(width, OVERLAP_X).map(([x, wide]) => ({ x, y, width: wide, height: tall })),
    );
}

const area = (rect: Rect) => rect.width * rect.height;

function overlap(a: Rect, b: Rect) {
    const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
    return Math.max(0, width) * Math.max(0, height);
}

/** One box for something two tiles both saw: it covers both and keeps the longer reading. */
export function mergeBoxes(boxes: Box[]): Box[] {
    const kept: Box[] = [];
    for (const box of boxes) {
        const same = kept.find(
            (other) => overlap(box.rect, other.rect) > Math.min(area(box.rect), area(other.rect)) / 2,
        );
        if (!same) {
            kept.push(box);
            continue;
        }
        same.rect = union(same.rect, box.rect);
        if ((box.found?.text.length ?? 0) > (same.found?.text.length ?? 0)) same.found = box.found;
    }
    return kept.map((box, i) => ({ ...box, id: `found-${i}` }));
}
