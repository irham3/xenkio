import { v4 as uuidv4 } from 'uuid';
import { keepOnPage, type Size } from '@/features/sign-pdf/placement';
import type { EditItem } from '../types';

/** The area covered by a set of items, in view-space points. */
export function bounds(items: EditItem[]) {
    const left = Math.min(...items.map((i) => i.box.x));
    const top = Math.min(...items.map((i) => i.box.y));
    const right = Math.max(...items.map((i) => i.box.x + i.box.width));
    const bottom = Math.max(...items.map((i) => i.box.y + i.box.height));
    return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * Copies of `items` for `page`, moved by (dx, dy) and kept on it. A copied line of existing text
 * becomes plain text: its cover stays with the original, so it is not hidden twice.
 */
export function cloneItems(items: EditItem[], pageKey: number, page: Size, dx: number, dy: number): EditItem[] {
    return items.map((item) => {
        const copy = { ...item, id: uuidv4(), pageIndex: pageKey };
        if (copy.kind === 'text') {
            delete copy.cover;
            delete copy.source;
        }
        return { ...copy, box: keepOnPage(page, { ...item.box, x: item.box.x + dx, y: item.box.y + dy }) };
    });
}
