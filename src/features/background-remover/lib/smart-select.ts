const MAX_RGB_DISTANCE = Math.sqrt(3 * 255 * 255);

/**
 * Magic-wand selection: marks every pixel whose colour is within `tolerance` (0-100) of the pixel at
 * (x, y). With `connected` it only grows through touching pixels; otherwise it picks the whole image.
 * Returns a mask with 255 inside the selection, 128 on its outer edge (a soft edge) and 0 outside.
 */
export function selectSimilar(
    rgba: Uint8ClampedArray,
    width: number,
    height: number,
    x: number,
    y: number,
    tolerance: number,
    connected: boolean,
): Uint8Array {
    const total = width * height;
    const seed = Math.floor(y) * width + Math.floor(x);
    const mask = new Uint8Array(total);
    if (seed < 0 || seed >= total) return mask;

    const limit = (tolerance / 100) * MAX_RGB_DISTANCE;
    const limitSq = limit * limit;
    const sr = rgba[seed * 4];
    const sg = rgba[seed * 4 + 1];
    const sb = rgba[seed * 4 + 2];
    const matches = (i: number) => {
        const dr = rgba[i * 4] - sr;
        const dg = rgba[i * 4 + 1] - sg;
        const db = rgba[i * 4 + 2] - sb;
        return dr * dr + dg * dg + db * db <= limitSq;
    };

    if (connected) {
        // Each pixel is pushed at most once, so the stack never outgrows the image.
        const stack = new Int32Array(total);
        let top = 0;
        stack[top++] = seed;
        mask[seed] = 255;
        while (top > 0) {
            const i = stack[--top];
            const col = i % width;
            const neighbours = [col > 0 ? i - 1 : -1, col < width - 1 ? i + 1 : -1, i - width, i + width];
            for (const n of neighbours) {
                if (n < 0 || n >= total || mask[n] || !matches(n)) continue;
                mask[n] = 255;
                stack[top++] = n;
            }
        }
    } else {
        for (let i = 0; i < total; i++) if (matches(i)) mask[i] = 255;
    }

    // Soften the edge: an unselected pixel touching the selection gets half weight.
    const soft = mask.slice();
    for (let i = 0; i < total; i++) {
        if (mask[i]) continue;
        const col = i % width;
        if (
            (col > 0 && mask[i - 1] === 255) ||
            (col < width - 1 && mask[i + 1] === 255) ||
            (i >= width && mask[i - width] === 255) ||
            (i + width < total && mask[i + width] === 255)
        )
            soft[i] = 128;
    }
    return soft;
}
