import type { PageInfo, PlacedBox } from '@/features/sign-pdf/placement';
import type { EditItem, PageRef } from '../types';

/**
 * Turning a page a quarter turn clockwise moves view-space point (x, y) to (height - y, x).
 * As a pdf.js matrix, that is [0, 1, -1, 0, height, 0] applied after the page's own transform.
 */
export function rotatePageInfo({ width, height, transform: [a, b, c, d, e, f] }: PageInfo): PageInfo {
    return {
        width: height,
        height: width,
        transform: [
            // m = [0, 1, -1, 0, height, 0] times the old transform.
            -b,
            a,
            -d,
            c,
            height - f,
            e,
        ],
    };
}

/** The view of a page after `degrees` of extra clockwise rotation (a multiple of 90). */
export function rotatedInfo(info: PageInfo, degrees: number): PageInfo {
    let next = info;
    for (let turns = (((degrees % 360) + 360) % 360) / 90; turns > 0; turns--) next = rotatePageInfo(next);
    return next;
}

const quarter = (box: PlacedBox, pageHeight: number): PlacedBox => {
    const centreX = pageHeight - (box.y + box.height / 2);
    const centreY = box.x + box.width / 2;
    return {
        x: centreX - box.width / 2,
        y: centreY - box.height / 2,
        width: box.width,
        height: box.height,
        rotation: (box.rotation + 90) % 360,
    };
};

/** Moves an edit along with its page when the page is turned a quarter clockwise. */
export function rotateItem(item: EditItem, pageHeight: number): EditItem {
    const box = quarter(item.box, pageHeight);
    if (item.kind !== 'text' || !item.cover) return { ...item, box };
    // A cover is a plain rectangle, so it swaps its sides instead of tilting.
    const { x, y, width, height } = item.cover;
    const centreX = pageHeight - (y + height / 2);
    const centreY = x + width / 2;
    return {
        ...item,
        box,
        cover: { ...item.cover, x: centreX - height / 2, y: centreY - width / 2, width: height, height: width },
    };
}

/** The info of a page as displayed, for placing edits on it. */
export function pageInfoOf(sources: { pages: PageInfo[] }[], ref: PageRef): PageInfo {
    if (ref.blank) {
        return { ...ref.blank, transform: [1, 0, 0, -1, 0, ref.blank.height] };
    }
    return sources[ref.source].pages[ref.index];
}
