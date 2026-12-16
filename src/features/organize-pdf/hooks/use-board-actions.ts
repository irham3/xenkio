import { useMemo } from 'react';
import {
    Rotation,
    deletePages,
    duplicatePages,
    insertBlank,
    movePages,
    pagesAtParity,
    reversePages,
    rotatePages,
} from '../lib/board';
import { pagesWord } from '../lib/pages-word';
import { OrganizeFile } from '../types';
import { visibleSize } from '../components/page-card';
import type { useBoard } from './use-board';
import { keyOf } from './use-page-renderer';

const A4 = { width: 595.28, height: 841.89 };

/** The board edits behind the toolbar, the quick actions and the page cards. */
export function useBoardActions(
    board: ReturnType<typeof useBoard>,
    files: OrganizeFile[],
    upright: ReadonlyMap<string, Rotation>,
) {
    const { pages, selected, change, select } = board;
    const fileById = useMemo(() => new Map(files.map((file) => [file.id, file])), [files]);
    const selectedPages = useMemo(() => pages.filter((page) => selected.has(page.id)), [pages, selected]);

    // Every board change below is one undo step.
    const rotate = (ids: ReadonlySet<string>, delta: number) =>
        change(rotatePages(pages, ids, delta), `Rotated ${pagesWord(ids.size)} ${delta < 0 ? 'left' : 'right'}`);

    const remove = (ids: ReadonlySet<string>) => {
        const first = pages.findIndex((page) => ids.has(page.id));
        const next = deletePages(pages, ids);
        change(
            next,
            `Deleted ${pagesWord(ids.size)}`,
            [...selected].filter((id) => !ids.has(id)),
        );
        const neighbour = next[Math.min(first, next.length - 1)];
        if (neighbour) board.setFocusId(neighbour.id);
    };

    const move = (ids: ReadonlySet<string>, target: number) => {
        const next = movePages(pages, ids, target);
        const position = next.findIndex((page) => ids.has(page.id)) + 1;
        change(next, `Moved ${pagesWord(ids.size)} to position ${position}`);
    };

    const duplicate = () => {
        const { pages: next, copies } = duplicatePages(pages, selected, () => crypto.randomUUID());
        change(next, `Duplicated ${pagesWord(copies.length)}`);
    };

    const addBlank = () => {
        const last = pages.reduce((at, page, i) => (selected.has(page.id) ? i : at), -1);
        const index = last >= 0 ? last + 1 : pages.length;
        const neighbour = pages[index - 1] ?? pages[index];
        const size =
            (neighbour &&
                visibleSize(neighbour, neighbour.kind === 'page' ? fileById.get(neighbour.fileId) : undefined)) ??
            A4;
        const sideways = neighbour ? neighbour.rotation % 180 !== 0 : false;
        const { pages: next, id } = insertBlank(
            pages,
            index,
            sideways ? { width: size.height, height: size.width } : size,
            () => crypto.randomUUID(),
        );
        change(next, `Inserted a blank page at position ${index + 1}`, [id]);
        board.setAnchor(id);
        board.setFocusId(id);
    };

    const reverse = () => {
        const subset = selected.size > 1;
        change(
            reversePages(pages, selected),
            subset ? `Reversed the order of ${pagesWord(selected.size)}` : 'Reversed all pages',
        );
    };

    const turned = pages.filter(
        (page) =>
            page.kind === 'page' &&
            (upright.get(keyOf(page.fileId, page.pageIndex)) ?? page.rotation) !== page.rotation,
    );

    const fixRotation = () => {
        const ids = new Set(turned.map((page) => page.id));
        change(
            pages.map((page) =>
                page.kind === 'page' && ids.has(page.id)
                    ? { ...page, rotation: upright.get(keyOf(page.fileId, page.pageIndex)) ?? page.rotation }
                    : page,
            ),
            `Turned ${pagesWord(ids.size)} upright`,
        );
    };

    const selectParity = (parity: 'odd' | 'even') => {
        const ids = pagesAtParity(pages, parity);
        select(ids, `Selected ${ids.length} ${parity} ${ids.length === 1 ? 'page' : 'pages'}`);
        board.setAnchor(null);
    };

    return { selectedPages, rotate, remove, move, duplicate, addBlank, reverse, turned, fixRotation, selectParity };
}
