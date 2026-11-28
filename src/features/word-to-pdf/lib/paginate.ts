/** Vertical extent of something that should not be sliced, such as a line of text. */
export interface Box {
    top: number;
    bottom: number;
}

/**
 * Offsets at which to cut a tall rendered section into pages, moved up so that
 * no box is split. A box taller than a page is cut at the page edge.
 */
export function findPageBreaks(
    contentBottom: number,
    firstRoom: number,
    room: number,
    boxes: Box[]
): number[] {
    const breaks: number[] = [];
    let start = 0;
    let available = firstRoom;

    while (available > 0 && contentBottom - start > available + 1) {
        const limit = start + available;
        let cut = limit;
        let hit = boxes.find((box) => box.top < cut && box.bottom > cut);
        while (hit && hit.top > start) {
            const top: number = hit.top;
            cut = top;
            hit = boxes.find((box) => box.top < top && box.bottom > top);
        }
        if (hit) cut = limit;
        breaks.push(cut);
        start = cut;
        available = room;
    }

    return breaks;
}
