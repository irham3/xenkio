export interface Placement {
    x: number;
    y: number;
    width: number;
    height: number;
    /** Degrees, counterclockwise, around (x, y). */
    rotate: number;
}

/**
 * Where to draw an upright picture of a page so it covers what a viewer shows. `view` is the visible
 * box [x0, y0, x1, y1] in page space and `rotate` the page's clockwise /Rotate, both as pdf.js gives them.
 */
export function placement(view: readonly number[], rotate: number): Placement {
    const [x0, y0, x1, y1] = view;
    const width = x1 - x0;
    const height = y1 - y0;
    switch (((rotate % 360) + 360) % 360) {
        case 90:
            return { x: x1, y: y0, width: height, height: width, rotate: 90 };
        case 180:
            return { x: x1, y: y1, width, height, rotate: 180 };
        case 270:
            return { x: x0, y: y1, width: height, height: width, rotate: 270 };
        default:
            return { x: x0, y: y0, width, height, rotate: 0 };
    }
}
