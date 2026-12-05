import { describe, expect, it } from 'vitest';
import { boxToPdf, type PageInfo, type PlacedBox } from '@/features/sign-pdf/placement';
import { rotateItem, rotatedInfo } from './rotate';
import type { ShapeItem } from '../types';

// A 600 x 800 page whose view is the plain flip pdf.js gives an unrotated page.
const page: PageInfo = { width: 600, height: 800, transform: [1, 0, 0, -1, 0, 800] };
const box: PlacedBox = { x: 100, y: 50, width: 200, height: 40, rotation: 0 };

describe('page rotation', () => {
    it('keeps an edit on the same spot of the page content', () => {
        const before = boxToPdf(page, box);
        const item = rotateItem(
            { id: 'a', kind: 'shape', pageIndex: 0, box, fill: '#000000', multiply: false } as ShapeItem,
            page.height,
        );
        const after = boxToPdf(rotatedInfo(page, 90), item.box);
        expect(after.x).toBeCloseTo(before.x);
        expect(after.y).toBeCloseTo(before.y);
        expect(after.width).toBeCloseTo(before.width);
        expect(after.height).toBeCloseTo(before.height);
        expect(after.rotate).toBeCloseTo(before.rotate);
    });

    it('returns to the start after four turns', () => {
        expect(rotatedInfo(page, 360)).toEqual(page);
        expect(rotatedInfo(page, 180).width).toBe(600);
        expect(rotatedInfo(page, 90).width).toBe(800);
    });
});
