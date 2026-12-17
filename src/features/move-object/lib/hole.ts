/** A rectangle in image pixels; `right` and `bottom` are exclusive. */
export interface Rect {
    x: number;
    y: number;
    right: number;
    bottom: number;
}

/** The smallest rectangle around every non-zero value of a mask, or null for an empty mask. */
export function boundsOf(mask: Uint8Array, width: number, height: number): Rect | null {
    let x = width;
    let y = height;
    let right = 0;
    let bottom = 0;
    for (let row = 0; row < height; row++) {
        for (let column = 0; column < width; column++) {
            if (!mask[row * width + column]) continue;
            x = Math.min(x, column);
            y = Math.min(y, row);
            right = Math.max(right, column + 1);
            bottom = Math.max(bottom, row + 1);
        }
    }
    return right > x ? { x, y, right, bottom } : null;
}

/**
 * The part of the photo the model looks at to fill a hole: the hole with as much again around it on every
 * side, kept inside the photo. The model needs that much surrounding scene to continue it convincingly.
 */
export function contextAround(hole: Rect, width: number, height: number): Rect {
    const margin = Math.max(32, Math.round(Math.max(hole.right - hole.x, hole.bottom - hole.y)));
    return {
        x: Math.max(0, hole.x - margin),
        y: Math.max(0, hole.y - margin),
        right: Math.min(width, hole.right + margin),
        bottom: Math.min(height, hole.bottom + margin),
    };
}

/**
 * Paints every unknown pixel with the average colour of the known ones, so the object itself never shows
 * through as context while the hole is being filled.
 */
export function clearHole(pixels: Uint8ClampedArray, known: Uint8Array) {
    const sum = [0, 0, 0];
    let count = 0;
    known.forEach((value, i) => {
        if (!value) return;
        for (let c = 0; c < 3; c++) sum[c] += pixels[i * 4 + c];
        count++;
    });
    const average = sum.map((total) => (count ? Math.round(total / count) : 128));
    known.forEach((value, i) => {
        if (value) return;
        pixels.set(average, i * 4);
        pixels[i * 4 + 3] = 255;
    });
}
