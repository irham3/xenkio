import { luminance, type Raster } from './geometry';

export type Mode = 'colour' | 'grey' | 'bw';

/** What the bare paper looks like across the page, on a coarse grid: the light left after shadows. */
function paper(image: Raster) {
    const { width, height, data } = image;
    const cell = Math.max(8, Math.round(Math.max(width, height) / 48));
    const columns = Math.ceil(width / cell);
    const rows = Math.ceil(height / cell);
    const light = new Float32Array(columns * rows * 3);
    for (let y = 0; y < height; y += 2)
        for (let x = 0; x < width; x += 2) {
            const at = (Math.floor(y / cell) * columns + Math.floor(x / cell)) * 3;
            const i = (y * width + x) * 4;
            for (let c = 0; c < 3; c++) light[at + c] = Math.max(light[at + c], data[i + c]);
        }
    // The brightest of the neighbours, so that a cell full of ink still knows the paper around it
    const spread = new Float32Array(light.length);
    for (let y = 0; y < rows; y++)
        for (let x = 0; x < columns; x++)
            for (let dy = -1; dy <= 1; dy++)
                for (let dx = -1; dx <= 1; dx++) {
                    const from =
                        Math.min(Math.max(y + dy, 0), rows - 1) * columns + Math.min(Math.max(x + dx, 0), columns - 1);
                    for (let c = 0; c < 3; c++) {
                        const at = (y * columns + x) * 3 + c;
                        spread[at] = Math.max(spread[at], light[from * 3 + c]);
                    }
                }
    return (x: number, y: number, c: number) => {
        const u = Math.min(Math.max(x / cell - 0.5, 0), columns - 1);
        const v = Math.min(Math.max(y / cell - 0.5, 0), rows - 1);
        const [x0, y0] = [Math.floor(u), Math.floor(v)];
        const [x1, y1] = [Math.min(x0 + 1, columns - 1), Math.min(y0 + 1, rows - 1)];
        const [fx, fy] = [u - x0, v - y0];
        const value = (cx: number, cy: number) => spread[(cy * columns + cx) * 3 + c];
        return (
            (value(x0, y0) * (1 - fx) + value(x1, y0) * fx) * (1 - fy) +
            (value(x0, y1) * (1 - fx) + value(x1, y1) * fx) * fy
        );
    };
}

/** Evens out shadows and colour casts so the paper turns white, then reduces to grey or black and white. */
export function enhance(image: Raster, mode: Mode): void {
    const background = paper(image);
    const { width, height, data } = image;
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            for (let c = 0; c < 3; c++) data[i + c] = (data[i + c] * 250) / Math.max(background(x, y, c), 1);
            if (mode === 'colour') continue;
            const grey = luminance(image, i);
            data.fill(mode === 'bw' ? (grey < 190 ? 0 : 255) : grey, i, i + 3);
        }
}
