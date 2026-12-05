import type { Crop } from '../types';

const MIN = 20;

/** A dragged rectangle (any two corners), clamped to the page and never smaller than MIN points. */
export function cropFromDrag(
    a: { x: number; y: number },
    b: { x: number; y: number },
    page: { width: number; height: number },
): Crop | null {
    const left = Math.max(0, Math.min(a.x, b.x));
    const top = Math.max(0, Math.min(a.y, b.y));
    const right = Math.min(page.width, Math.max(a.x, b.x));
    const bottom = Math.min(page.height, Math.max(a.y, b.y));
    return right - left < MIN || bottom - top < MIN
        ? null
        : { x: left, y: top, width: right - left, height: bottom - top };
}

/** Turns a crop a quarter clockwise with its page: view-space (x, y) moves to (height - y, x). */
export function rotateCrop({ x, y, width, height }: Crop, pageHeight: number): Crop {
    return { x: pageHeight - (y + height), y: x, width: height, height: width };
}
