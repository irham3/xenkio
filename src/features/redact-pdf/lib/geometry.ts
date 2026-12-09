/** A rectangle in view space: points from the top-left corner of the page as it is shown. */
export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** An affine matrix in pdf.js order: [a, b, c, d, e, f]. */
export type Matrix = [number, number, number, number, number, number];

/**
 * Maps PDF user space to view space, the same way pdf.js builds a page viewport: the CropBox
 * (`view`, as [x0, y0, x1, y1]) is moved to the origin, the y axis is flipped, and the page's
 * /Rotate is applied clockwise. Pixels at a given resolution are this space times `scale`.
 */
export function viewTransform(view: readonly number[], rotate: number, scale = 1): Matrix {
    const [x0, y0, x1, y1] = view;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const turn = ((rotate % 360) + 360) % 360;
    const [a, b, c, d] =
        turn === 90 ? [0, 1, 1, 0] : turn === 180 ? [-1, 0, 0, 1] : turn === 270 ? [0, -1, -1, 0] : [1, 0, 0, -1];
    const sideways = a === 0;
    const offsetX = (sideways ? Math.abs(cy - y0) : Math.abs(cx - x0)) * scale;
    const offsetY = (sideways ? Math.abs(cx - x0) : Math.abs(cy - y0)) * scale;
    return [
        a * scale,
        b * scale,
        c * scale,
        d * scale,
        offsetX - a * scale * cx - c * scale * cy,
        offsetY - b * scale * cx - d * scale * cy,
    ];
}

/** Width and height of the page as shown, in points. */
export function viewSize(view: readonly number[], rotate: number) {
    const width = Math.abs(view[2] - view[0]);
    const height = Math.abs(view[3] - view[1]);
    return ((rotate % 180) + 180) % 180 === 90 ? { width: height, height: width } : { width, height };
}

/** `outer` applied after `inner`. */
export const multiply = (outer: readonly number[], inner: readonly number[]): Matrix => [
    outer[0] * inner[0] + outer[2] * inner[1],
    outer[1] * inner[0] + outer[3] * inner[1],
    outer[0] * inner[2] + outer[2] * inner[3],
    outer[1] * inner[2] + outer[3] * inner[3],
    outer[0] * inner[4] + outer[2] * inner[5] + outer[4],
    outer[1] * inner[4] + outer[3] * inner[5] + outer[5],
];

export const apply = (m: readonly number[], x: number, y: number): [number, number] => [
    m[0] * x + m[2] * y + m[4],
    m[1] * x + m[3] * y + m[5],
];

/** The upright rectangle around a quad given as four corners. */
export function boundsOf(points: [number, number][]): Rect {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Glyphs reach about this far below and above the baseline, in font sizes; kept generous on purpose. */
export const DESCENT = 0.3;
export const ASCENT = 1.0;

/**
 * The view-space rectangle around part of a text run. `m` maps the run's own text space (font
 * size 1, origin on the baseline) to view space; `from` and `to` are distances along the baseline
 * in that space. Works for turned and mirrored text, since it bounds all four corners.
 */
export function spanRect(m: readonly number[], from: number, to: number): Rect {
    return boundsOf([apply(m, from, -DESCENT), apply(m, to, -DESCENT), apply(m, from, ASCENT), apply(m, to, ASCENT)]);
}

/**
 * The pixels a view-space box covers in an image of the page drawn at `scale` pixels per point.
 * Rounded outward and grown by `bleed` pixels, so a glyph that the box touches is never left
 * half visible. Clamped to the image.
 */
export function toPixels(box: Rect, scale: number, size: { width: number; height: number }, bleed = 1) {
    const left = Math.max(0, Math.floor(box.x * scale) - bleed);
    const top = Math.max(0, Math.floor(box.y * scale) - bleed);
    const right = Math.min(size.width, Math.ceil((box.x + box.width) * scale) + bleed);
    const bottom = Math.min(size.height, Math.ceil((box.y + box.height) * scale) + bleed);
    return { x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

export const union = (a: Rect, b: Rect): Rect => {
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    return {
        x,
        y,
        width: Math.max(a.x + a.width, b.x + b.width) - x,
        height: Math.max(a.y + a.height, b.y + b.height) - y,
    };
};

const area = (r: Rect) => Math.max(0, r.width) * Math.max(0, r.height);

/** How much of `inner` lies inside `outer`, from 0 to 1. */
export function coverage(inner: Rect, outer: Rect) {
    const w = Math.min(inner.x + inner.width, outer.x + outer.width) - Math.max(inner.x, outer.x);
    const h = Math.min(inner.y + inner.height, outer.y + outer.height) - Math.max(inner.y, outer.y);
    const total = area(inner);
    return total === 0 || w <= 0 || h <= 0 ? 0 : (w * h) / total;
}

/** Keeps a box on the page and at least `min` points wide and tall. */
export function clampToPage(box: Rect, page: { width: number; height: number }, min = 4): Rect {
    const width = Math.min(page.width, Math.max(min, box.width));
    const height = Math.min(page.height, Math.max(min, box.height));
    return {
        x: Math.min(page.width - width, Math.max(0, box.x)),
        y: Math.min(page.height - height, Math.max(0, box.y)),
        width,
        height,
    };
}
