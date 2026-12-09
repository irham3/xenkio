/**
 * Coordinates for marks drawn on a PDF page.
 *
 * Marks are placed in "view space": points measured from the top-left corner of the page as a
 * viewer shows it, after the CropBox and /Rotate are applied, with y pointing down. Converting
 * to PDF user space here is what keeps a number in the visible corner of a rotated or cropped
 * page instead of the corner of the unrotated MediaBox.
 */

export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export type QuarterTurn = 0 | 90 | 180 | 270;

export interface PageView {
    /** Visible width and height, in points, as the page is displayed. */
    width: number;
    height: number;
    /** Clockwise display rotation from /Rotate. */
    rotation: QuarterTurn;
    /** Visible area in user space: the CropBox clipped to the MediaBox. */
    crop: Rect;
}

export interface Point {
    x: number;
    y: number;
}

/** A box in view space, given by its centre, size and clockwise rotation in degrees. */
export interface Placement {
    centre: Point;
    width: number;
    height: number;
    rotation: number;
}

export type Anchor =
    | 'top-left'
    | 'top-center'
    | 'top-right'
    | 'middle-left'
    | 'middle-center'
    | 'middle-right'
    | 'bottom-left'
    | 'bottom-center'
    | 'bottom-right';

/** /Rotate may be negative or above 360; viewers use it modulo 360 in quarter turns. */
export function normaliseRotation(degrees: number): QuarterTurn {
    const turned = (((Math.round(degrees / 90) * 90) % 360) + 360) % 360;
    return turned as QuarterTurn;
}

function intersect(a: Rect, b: Rect): Rect {
    const left = Math.max(Math.min(a.x, a.x + a.width), Math.min(b.x, b.x + b.width));
    const bottom = Math.max(Math.min(a.y, a.y + a.height), Math.min(b.y, b.y + b.height));
    const right = Math.min(Math.max(a.x, a.x + a.width), Math.max(b.x, b.x + b.width));
    const top = Math.min(Math.max(a.y, a.y + a.height), Math.max(b.y, b.y + b.height));
    // A CropBox wholly outside the MediaBox is broken; fall back to the MediaBox.
    if (right <= left || top <= bottom) return b;
    return { x: left, y: bottom, width: right - left, height: top - bottom };
}

export function pageView(mediaBox: Rect, cropBox: Rect, rotate: number): PageView {
    const crop = intersect(cropBox, mediaBox);
    const rotation = normaliseRotation(rotate);
    const sideways = rotation === 90 || rotation === 270;
    return {
        width: sideways ? crop.height : crop.width,
        height: sideways ? crop.width : crop.height,
        rotation,
        crop,
    };
}

/** Maps a view-space point to PDF user space. */
export function viewToUser({ crop: { x, y, width, height }, rotation }: PageView, point: Point): Point {
    switch (rotation) {
        case 90:
            return { x: x + point.y, y: y + point.x };
        case 180:
            return { x: x + width - point.x, y: y + point.y };
        case 270:
            return { x: x + width - point.y, y: y + height - point.x };
        default:
            return { x: x + point.x, y: y + height - point.y };
    }
}

/** Maps a PDF user-space point to view space (the inverse of viewToUser). */
export function userToView({ crop: { x, y, width, height }, rotation }: PageView, point: Point): Point {
    switch (rotation) {
        case 90:
            return { x: point.y - y, y: point.x - x };
        case 180:
            return { x: x + width - point.x, y: point.y - y };
        case 270:
            return { x: y + height - point.y, y: x + width - point.x };
        default:
            return { x: point.x - x, y: y + height - point.y };
    }
}

/** Rotates a view-space vector clockwise on screen (y points down). */
export function rotateVector({ x, y }: Point, degrees: number): Point {
    const radians = (degrees * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** Width and height of the upright box that holds a rotated box. */
export function boundsOf(width: number, height: number, rotation: number): { width: number; height: number } {
    const radians = (rotation * Math.PI) / 180;
    const cos = Math.abs(Math.cos(radians));
    const sin = Math.abs(Math.sin(radians));
    return { width: width * cos + height * sin, height: width * sin + height * cos };
}

/** Centre of a box placed at one of nine spots, `margin` points in from the visible edges. */
export function anchorCentre(
    view: Pick<PageView, 'width' | 'height'>,
    anchor: Anchor,
    margin: number,
    size: { width: number; height: number },
): Point {
    const [row, column] = anchor.split('-');
    const x =
        column === 'left'
            ? margin + size.width / 2
            : column === 'right'
              ? view.width - margin - size.width / 2
              : view.width / 2;
    const y =
        row === 'top'
            ? margin + size.height / 2
            : row === 'bottom'
              ? view.height - margin - size.height / 2
              : view.height / 2;
    return { x, y };
}

/** Most marks one tiled page gets; spacing grows past this so huge pages stay fast. */
export const MAX_TILES = 400;

/**
 * Centres for a tiled pattern of `size` boxes (already rotated bounds) covering the page,
 * every other row shifted half a step. The grid is centred on the page so it looks even.
 */
export function tileCentres(
    view: Pick<PageView, 'width' | 'height'>,
    size: { width: number; height: number },
    gap: number,
): Point[] {
    let stepX = Math.max(size.width + gap, 1);
    let stepY = Math.max(size.height + gap, 1);
    const count = () => (view.width / stepX + 3) * (view.height / stepY + 3);
    if (count() > MAX_TILES) {
        const grow = Math.sqrt(count() / MAX_TILES);
        stepX *= grow;
        stepY *= grow;
    }
    const centres: Point[] = [];
    const rows = Math.ceil(view.height / 2 / stepY) + 1;
    const columns = Math.ceil(view.width / 2 / stepX) + 1;
    for (let row = -rows; row <= rows; row++) {
        const shift = Math.abs(row) % 2 === 1 ? stepX / 2 : 0;
        for (let column = -columns; column <= columns; column++) {
            const x = view.width / 2 + column * stepX + shift;
            const y = view.height / 2 + row * stepY;
            // Keep only boxes that reach into the page.
            if (x + size.width / 2 <= 0 || x - size.width / 2 >= view.width) continue;
            if (y + size.height / 2 <= 0 || y - size.height / 2 >= view.height) continue;
            centres.push({ x, y });
        }
    }
    return centres;
}

/**
 * Where pdf-lib should start drawing a box so it lands on `placement` in view space.
 * pdf-lib draws from a box's bottom-left corner (`origin`, local to the box in view units,
 * measured from its centre) and rotates counter-clockwise around that point.
 */
export function toUserSpace(
    view: PageView,
    placement: Placement,
    origin: Point = { x: -placement.width / 2, y: placement.height / 2 },
): { x: number; y: number; rotate: number } {
    const offset = rotateVector(origin, placement.rotation);
    const point = viewToUser(view, { x: placement.centre.x + offset.x, y: placement.centre.y + offset.y });
    // The page is shown turned clockwise by /Rotate, so content drawn at that angle reads upright.
    return { ...point, rotate: view.rotation - placement.rotation };
}
