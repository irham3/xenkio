/** How far a pixel's colour may differ, per channel, and still count as the area being filled. */
const TOLERANCE = 48;

/**
 * Paints the area of similar colour around (`x`, `y`) with `colour`, in place, like a paint bucket. Each row is
 * filled in one sweep, so large areas stay fast.
 */
export function floodFill(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    x: number,
    y: number,
    colour: [number, number, number],
) {
    const start = (y * width + x) * 4;
    const target = [data[start], data[start + 1], data[start + 2]];
    if (target.every((value, c) => Math.abs(value - colour[c]) <= 2)) return;
    const matches = (pixel: number) => {
        const i = pixel * 4;
        return (
            Math.abs(data[i] - target[0]) <= TOLERANCE &&
            Math.abs(data[i + 1] - target[1]) <= TOLERANCE &&
            Math.abs(data[i + 2] - target[2]) <= TOLERANCE
        );
    };
    const seen = new Uint8Array(width * height);
    const stack = [y * width + x];
    while (stack.length) {
        const pixel = stack.pop() as number;
        const row = Math.floor(pixel / width);
        let left = pixel;
        while (left % width > 0 && !seen[left - 1] && matches(left - 1)) left--;
        let right = pixel;
        while (right % width < width - 1 && !seen[right + 1] && matches(right + 1)) right++;
        for (let p = left; p <= right; p++) {
            seen[p] = 1;
            data.set(colour, p * 4);
            data[p * 4 + 3] = 255;
            for (const next of [p - width, p + width]) {
                const nextRow = Math.floor(next / width);
                if (nextRow >= 0 && nextRow < height && nextRow !== row && !seen[next] && matches(next)) {
                    stack.push(next);
                }
            }
        }
    }
}
