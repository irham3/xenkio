import { describe, expect, it } from 'vitest';
import {
    BoardPage,
    dropTarget,
    duplicatePages,
    insertBlank,
    movePages,
    nudgePages,
    pagesAtParity,
    rangeBetween,
    reversePages,
    rotatePages,
} from './board';

const board = (...ids: string[]): BoardPage[] =>
    ids.map((id, pageIndex) => ({ id, kind: 'page', fileId: 'f', pageIndex, rotation: 0 }));
const ids = (pages: BoardPage[]) => pages.map((page) => page.id).join('');
const set = (...values: string[]) => new Set(values);

describe('board operations', () => {
    it('moves a block of pages to where it was dropped, either direction', () => {
        const pages = board('a', 'b', 'c', 'd', 'e');
        expect(ids(movePages(pages, set('a'), dropTarget(pages, 'a', 'c')))).toBe('bcade');
        expect(ids(movePages(pages, set('e'), dropTarget(pages, 'e', 'b')))).toBe('aebcd');
        expect(ids(movePages(pages, set('b', 'd'), dropTarget(pages, 'b', 'e')))).toBe('acebd');
        expect(ids(movePages(pages, set('b', 'd'), dropTarget(pages, 'd', 'a')))).toBe('bdace');
    });

    it('nudges a page or block one step and stops at the ends', () => {
        const pages = board('a', 'b', 'c', 'd');
        expect(ids(nudgePages(pages, set('b'), 1))).toBe('acbd');
        expect(ids(nudgePages(pages, set('b'), -1))).toBe('bacd');
        expect(nudgePages(pages, set('a'), -1)).toBe(pages);
        expect(ids(nudgePages(pages, set('b', 'c'), 2))).toBe('adbc');
        expect(ids(nudgePages(pages, set('d'), -3))).toBe('dabc');
    });

    it('rotates only the chosen pages and wraps at 360', () => {
        const rotated = rotatePages(rotatePages(board('a', 'b'), set('a'), -90), set('a'), -90);
        expect(rotated.map((page) => page.rotation)).toEqual([180, 0]);
        expect(rotatePages(rotated, set('a'), 270)[0].rotation).toBe(90);
    });

    it('duplicates each page right after itself', () => {
        let n = 0;
        const { pages, copies } = duplicatePages(board('a', 'b', 'c'), set('a', 'c'), () => `x${++n}`);
        expect(ids(pages)).toBe('ax1bcx2');
        expect(copies).toEqual(['x1', 'x2']);
    });

    it('inserts a blank page at a clamped position', () => {
        const { pages, id } = insertBlank(board('a', 'b'), 9, { width: 100, height: 200 }, () => 'z');
        expect(ids(pages)).toBe('abz');
        expect(pages[2]).toMatchObject({ id, kind: 'blank', width: 100, height: 200 });
    });

    it('reverses the whole board, or only the chosen pages in their own slots', () => {
        const pages = board('a', 'b', 'c', 'd', 'e');
        expect(ids(reversePages(pages, set()))).toBe('edcba');
        expect(ids(reversePages(pages, set('a', 'c', 'e')))).toBe('ebcda');
    });

    it('picks odd and even positions and shift ranges in board order', () => {
        const pages = board('a', 'b', 'c', 'd', 'e');
        expect(pagesAtParity(pages, 'odd')).toEqual(['a', 'c', 'e']);
        expect(pagesAtParity(pages, 'even')).toEqual(['b', 'd']);
        expect(rangeBetween(pages, 'd', 'b')).toEqual(['b', 'c', 'd']);
        expect(rangeBetween(pages, 'gone', 'b')).toEqual(['b']);
    });
});
