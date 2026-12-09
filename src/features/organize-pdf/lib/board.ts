/** Extra rotation, in degrees clockwise, applied on top of the page's own rotation. */
export type Rotation = 0 | 90 | 180 | 270;

/** A page copied from one of the opened files. */
export interface SourcePage {
    id: string;
    kind: 'page';
    fileId: string;
    /** Zero-based index of the page in its file. */
    pageIndex: number;
    rotation: Rotation;
}

/** An empty page added on the board, sized like the page it was inserted next to. */
export interface BlankPage {
    id: string;
    kind: 'blank';
    /** Size in PDF points as the page appears, before `rotation`. */
    width: number;
    height: number;
    rotation: Rotation;
}

export type BoardPage = SourcePage | BlankPage;

export type MakeId = () => string;

const QUARTER_TURNS: readonly Rotation[] = [0, 90, 180, 270];

export function normalizeRotation(degrees: number): Rotation {
    return QUARTER_TURNS[((Math.round(degrees / 90) % 4) + 4) % 4];
}

export function rotatePages(pages: BoardPage[], ids: ReadonlySet<string>, delta: number): BoardPage[] {
    return pages.map((page) =>
        ids.has(page.id) ? { ...page, rotation: normalizeRotation(page.rotation + delta) } : page,
    );
}

export function deletePages(pages: BoardPage[], ids: ReadonlySet<string>): BoardPage[] {
    return pages.filter((page) => !ids.has(page.id));
}

/** Places a copy of each chosen page right after it. Returns the new pages and the ids of the copies. */
export function duplicatePages(
    pages: BoardPage[],
    ids: ReadonlySet<string>,
    makeId: MakeId,
): { pages: BoardPage[]; copies: string[] } {
    const copies: string[] = [];
    const next = pages.flatMap((page) => {
        if (!ids.has(page.id)) return [page];
        const copy = { ...page, id: makeId() };
        copies.push(copy.id);
        return [page, copy];
    });
    return { pages: next, copies };
}

/** Inserts a blank page at `index` (clamped to the board). */
export function insertBlank(
    pages: BoardPage[],
    index: number,
    size: { width: number; height: number },
    makeId: MakeId,
): { pages: BoardPage[]; id: string } {
    const at = Math.max(0, Math.min(index, pages.length));
    const blank: BlankPage = { id: makeId(), kind: 'blank', width: size.width, height: size.height, rotation: 0 };
    return { pages: [...pages.slice(0, at), blank, ...pages.slice(at)], id: blank.id };
}

/**
 * Reverses the chosen pages among their own positions, or the whole board when fewer
 * than two pages are chosen. Pages that are not chosen stay where they are.
 */
export function reversePages(pages: BoardPage[], ids: ReadonlySet<string>): BoardPage[] {
    const positions = pages.flatMap((page, i) => (ids.size > 1 && !ids.has(page.id) ? [] : [i]));
    const reversed = positions.map((i) => pages[i]).reverse();
    const next = [...pages];
    positions.forEach((position, i) => {
        next[position] = reversed[i];
    });
    return next;
}

/**
 * Moves the chosen pages, as one block in their current order, so the block starts at
 * `target`, an index into the board as it is before the move.
 */
export function movePages(pages: BoardPage[], ids: ReadonlySet<string>, target: number): BoardPage[] {
    const moving = pages.filter((page) => ids.has(page.id));
    if (moving.length === 0) return pages;
    const before = pages.slice(0, Math.max(0, target)).filter((page) => !ids.has(page.id)).length;
    const rest = pages.filter((page) => !ids.has(page.id));
    return [...rest.slice(0, before), ...moving, ...rest.slice(before)];
}

/**
 * Where a drag of the chosen block onto `overId` should land, so dropping on a later page
 * puts the block after it and dropping on an earlier page puts it before, as a single drag does.
 */
export function dropTarget(pages: BoardPage[], activeId: string, overId: string): number {
    const from = pages.findIndex((page) => page.id === activeId);
    const to = pages.findIndex((page) => page.id === overId);
    if (from < 0 || to < 0) return from;
    return to > from ? to + 1 : to;
}

/** Moves the chosen block one step of `delta` positions, keeping it on the board. */
export function nudgePages(pages: BoardPage[], ids: ReadonlySet<string>, delta: number): BoardPage[] {
    const positions = pages.flatMap((page, i) => (ids.has(page.id) ? [i] : []));
    if (positions.length === 0 || delta === 0) return pages;
    const first = positions[0];
    const remaining = pages.length - positions.length;
    const start = Math.max(0, Math.min(first + delta, remaining));
    if (start === first && positions.every((p, i) => p === first + i)) return pages;
    const rest = pages.filter((page) => !ids.has(page.id));
    const moving = positions.map((i) => pages[i]);
    return [...rest.slice(0, start), ...moving, ...rest.slice(start)];
}

/** Ids of the pages in odd (1st, 3rd...) or even positions on the board. */
export function pagesAtParity(pages: BoardPage[], parity: 'odd' | 'even'): string[] {
    const offset = parity === 'odd' ? 0 : 1;
    return pages.filter((_, i) => i % 2 === offset).map((page) => page.id);
}

/** Ids from `anchorId` to `id` inclusive, in board order. Just `id` when the anchor is gone. */
export function rangeBetween(pages: BoardPage[], anchorId: string | null, id: string): string[] {
    const end = pages.findIndex((page) => page.id === id);
    const start = anchorId ? pages.findIndex((page) => page.id === anchorId) : -1;
    if (end < 0) return [];
    if (start < 0) return [id];
    const [low, high] = start < end ? [start, end] : [end, start];
    return pages.slice(low, high + 1).map((page) => page.id);
}
