import type { PlacedBox } from '@/features/sign-pdf/placement';
import type { EditItem } from '../types';

const isRedaction = (item: EditItem) => item.kind === 'shape' && item.redact === true;

/** The smallest upright rectangle that holds a box, turned or not. */
function extent({ x, y, width, height, rotation }: PlacedBox) {
    const radians = (rotation * Math.PI) / 180;
    const w = Math.abs(width * Math.cos(radians)) + Math.abs(height * Math.sin(radians));
    const h = Math.abs(width * Math.sin(radians)) + Math.abs(height * Math.cos(radians));
    const cx = x + width / 2;
    const cy = y + height / 2;
    return { left: cx - w / 2, right: cx + w / 2, top: cy - h / 2, bottom: cy + h / 2 };
}

const overlap = (a: PlacedBox, b: PlacedBox) => {
    const p = extent(a);
    const q = extent(b);
    return p.left < q.right && p.right > q.left && p.top < q.bottom && p.bottom > q.top;
};

/**
 * Drops every edit that lies under a redaction on the same page and touches it. Such an edit is
 * hidden on screen, but drawn into the file it would sit on top of the black box. The whole edit
 * goes, not only the covered part, since a covered part left behind could be read back out.
 * Edits above a redaction (later in the list) are kept: they are what the user put on the box.
 */
export function withoutCoveredItems(items: EditItem[]): EditItem[] {
    return items.filter((item, index) => {
        if (isRedaction(item)) return true;
        return !items.some(
            (other, at) =>
                at > index && isRedaction(other) && other.pageIndex === item.pageIndex && overlap(item.box, other.box),
        );
    });
}
