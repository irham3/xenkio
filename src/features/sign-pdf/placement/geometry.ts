/**
 * Boxes live in "view space": PDF points measured from the top-left corner of the page
 * as it is displayed (after /Rotate and CropBox). The on-screen position is a percentage
 * of that space, so zoom, responsive width and devicePixelRatio never enter the math.
 */
export interface PageInfo {
    width: number;
    height: number;
    /** pdf.js viewport transform at scale 1: PDF user space to view space. */
    transform: number[];
}

export interface PlacedBox {
    /** Top-left corner before rotation. */
    x: number;
    y: number;
    width: number;
    height: number;
    /** Degrees, clockwise on screen, around the box centre. */
    rotation: number;
}

export interface Size {
    width: number;
    height: number;
}

const clamp = (value: number, a: number, b: number) => Math.min(Math.max(value, Math.min(a, b)), Math.max(a, b));

function rotateVector(x: number, y: number, degrees: number) {
    const radians = (degrees * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** Arguments for pdf-lib's drawImage that reproduce the on-screen box. */
export function boxToPdf({ transform: [a, b, c, d, e, f] }: PageInfo, box: PlacedBox) {
    const toUser = (dx: number, dy: number) => {
        const offset = rotateVector(dx, dy, box.rotation);
        const vx = box.x + box.width / 2 + offset.x - e;
        const vy = box.y + box.height / 2 + offset.y - f;
        const det = a * d - b * c;
        return { x: (d * vx - c * vy) / det, y: (a * vy - b * vx) / det };
    };
    const bottomLeft = toUser(-box.width / 2, box.height / 2);
    const bottomRight = toUser(box.width / 2, box.height / 2);
    const topLeft = toUser(-box.width / 2, -box.height / 2);

    return {
        x: bottomLeft.x,
        y: bottomLeft.y,
        width: Math.hypot(bottomRight.x - bottomLeft.x, bottomRight.y - bottomLeft.y),
        height: Math.hypot(topLeft.x - bottomLeft.x, topLeft.y - bottomLeft.y),
        rotate: (Math.atan2(bottomRight.y - bottomLeft.y, bottomRight.x - bottomLeft.x) * 180) / Math.PI,
    };
}

/** User-space position of a view-space point. */
export function pointToPdf({ transform: [a, b, c, d, e, f] }: PageInfo, x: number, y: number) {
    const vx = x - e;
    const vy = y - f;
    const det = a * d - b * c;
    return { x: (d * vx - c * vy) / det, y: (a * vy - b * vx) / det };
}

/** Keeps the rotated box inside the page (centred overlap if it is larger than the page). */
export function keepOnPage<T extends PlacedBox>(page: Size, box: T): T {
    const wide = rotateVector(box.width, 0, box.rotation);
    const tall = rotateVector(0, box.height, box.rotation);
    const halfX = (Math.abs(wide.x) + Math.abs(tall.x)) / 2;
    const halfY = (Math.abs(wide.y) + Math.abs(tall.y)) / 2;
    return {
        ...box,
        x: clamp(box.x + box.width / 2, halfX, page.width - halfX) - box.width / 2,
        y: clamp(box.y + box.height / 2, halfY, page.height - halfY) - box.height / 2,
    };
}

/** A box of the given size centred on a point, shrunk to fit the page. */
export function boxAt(page: Size, size: Size, centreX: number, centreY: number): PlacedBox {
    const scale = Math.min(1, page.width / size.width, page.height / size.height);
    const width = size.width * scale;
    const height = size.height * scale;
    return keepOnPage(page, { x: centreX - width / 2, y: centreY - height / 2, width, height, rotation: 0 });
}

/** Resizes from the bottom-right handle while the top-left corner stays put. */
export function resizeBox(
    page: Size,
    box: PlacedBox,
    dx: number,
    dy: number,
    min: Size,
    keepAspect: boolean,
): PlacedBox {
    const local = rotateVector(dx, dy, -box.rotation);
    let width = clamp(box.width + local.x, min.width, page.width);
    let height = clamp(box.height + local.y, min.height, page.height);

    if (keepAspect) {
        const wanted =
            ((box.width + local.x) * box.width + (box.height + local.y) * box.height) /
            (box.width ** 2 + box.height ** 2);
        const scale = clamp(
            wanted,
            Math.max(min.width / box.width, min.height / box.height),
            Math.min(page.width / box.width, page.height / box.height),
        );
        width = box.width * scale;
        height = box.height * scale;
    }

    const shift = rotateVector((width - box.width) / 2, (height - box.height) / 2, box.rotation);
    return {
        ...box,
        x: box.x + box.width / 2 + shift.x - width / 2,
        y: box.y + box.height / 2 + shift.y - height / 2,
        width,
        height,
    };
}
