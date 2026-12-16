/** Finding a page in a photo and laying it flat. */

export type Point = { x: number; y: number };
/** Clockwise on screen, starting at the top left. */
export type Quad = [Point, Point, Point, Point];
export interface Raster {
    data: Uint8ClampedArray;
    width: number;
    height: number;
}

export const luminance = ({ data }: Raster, i: number) => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];

function blurred(image: Raster): Uint8Array {
    const { width, height } = image;
    const gray = new Uint8Array(width * height);
    for (let i = 0; i < gray.length; i++) gray[i] = luminance(image, i * 4);
    const out = new Uint8Array(gray.length);
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
            let sum = 0;
            let count = 0;
            for (let dy = -1; dy <= 1; dy++)
                for (let dx = -1; dx <= 1; dx++) {
                    if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) continue;
                    sum += gray[(y + dy) * width + x + dx];
                    count++;
                }
            out[y * width + x] = sum / count;
        }
    return out;
}

/** Otsu's threshold: the level that best splits the pixels into a dark and a light group. */
function threshold(gray: Uint8Array): number {
    const histogram = new Array<number>(256).fill(0);
    for (const value of gray) histogram[value]++;
    const total = gray.reduce((sum, value) => sum + value, 0);
    let count = 0;
    let sum = 0;
    let best = 0;
    let level = 127;
    for (let t = 0; t < 256; t++) {
        count += histogram[t];
        sum += t * histogram[t];
        if (!count || count === gray.length) continue;
        const spread = count * (gray.length - count) * (sum / count - (total - sum) / (gray.length - count)) ** 2;
        if (spread > best) {
            best = spread;
            level = t;
        }
    }
    return level;
}

/** The largest connected group of light pixels, as its size and the leftmost and rightmost pixel of each row. */
function largestRegion(gray: Uint8Array, width: number, level: number) {
    const seen = new Uint8Array(gray.length);
    let best = { size: 0, outline: [] as Point[] };
    for (let start = 0; start < gray.length; start++) {
        if (seen[start] || gray[start] <= level) continue;
        seen[start] = 1;
        const members = [start];
        for (let next = 0; next < members.length; next++) {
            const at = members[next];
            const x = at % width;
            for (const to of [x ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width]) {
                if (to < 0 || to >= gray.length || seen[to] || gray[to] <= level) continue;
                seen[to] = 1;
                members.push(to);
            }
        }
        if (members.length <= best.size) continue;
        const rows = new Map<number, [number, number]>();
        for (const at of members) {
            const x = at % width;
            const y = (at - x) / width;
            const row = rows.get(y);
            if (row) [row[0], row[1]] = [Math.min(row[0], x), Math.max(row[1], x)];
            else rows.set(y, [x, x]);
        }
        const outline = [...rows].flatMap(([y, [left, right]]) => [
            { x: left, y },
            { x: right, y },
        ]);
        best = { size: members.length, outline };
    }
    return best;
}

const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

function convexHull(points: Point[]): Point[] {
    const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
    const half = (list: Point[]) => {
        const out: Point[] = [];
        for (const point of list) {
            while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], point) <= 0) out.pop();
            out.push(point);
        }
        return out.slice(0, -1);
    };
    return [...half(sorted), ...half(sorted.reverse())];
}

export function area(points: Point[]): number {
    return (
        Math.abs(points.reduce((sum, p, i) => sum + cross({ x: 0, y: 0 }, p, points[(i + 1) % points.length]), 0)) / 2
    );
}

/** The four hull points that enclose the most: the corners of a page, however it is turned. */
function largestQuad(hull: Point[]): Quad | null {
    const points = [...hull];
    // Drop the flattest points first, so that trying every four stays quick
    while (points.length > 24) {
        const flatness = points.map((p, i) =>
            Math.abs(cross(points.at(i - 1) ?? p, p, points[(i + 1) % points.length])),
        );
        points.splice(flatness.indexOf(Math.min(...flatness)), 1);
    }
    let best: Quad | null = null;
    let most = 0;
    for (let a = 0; a < points.length; a++)
        for (let b = a + 1; b < points.length; b++)
            for (let c = b + 1; c < points.length; c++)
                for (let d = c + 1; d < points.length; d++) {
                    const quad: Quad = [points[a], points[b], points[c], points[d]];
                    const size = area(quad);
                    if (size > most) [best, most] = [quad, size];
                }
    return best;
}

export function orderCorners(points: Quad): Quad {
    const cx = points.reduce((sum, p) => sum + p.x, 0) / 4;
    const cy = points.reduce((sum, p) => sum + p.y, 0) / 4;
    const around = [...points].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
    const sums = around.map((p) => p.x + p.y);
    const first = sums.indexOf(Math.min(...sums));
    return [0, 1, 2, 3].map((i) => around[(first + i) % 4]) as Quad;
}

/**
 * The corners of the light page in a photo, or null when no page stands out. Meant for a small copy of the photo
 * (a few hundred pixels) with the page on a darker surface.
 */
export function detectCorners(image: Raster): Quad | null {
    const gray = blurred(image);
    const region = largestRegion(gray, image.width, threshold(gray));
    const frame = image.width * image.height;
    if (region.size < frame * 0.15) return null;
    const quad = largestQuad(convexHull(region.outline));
    // A region that fills little of its own corners is not a page
    if (!quad || region.size < area(quad) * 0.7) return null;
    // Just inside the edge, so that no sliver of the surface ends up on the page
    const cx = quad.reduce((sum, p) => sum + p.x, 0) / 4;
    const cy = quad.reduce((sum, p) => sum + p.y, 0) / 4;
    return orderCorners(quad.map((p) => ({ x: p.x + (cx - p.x) * 0.008, y: p.y + (cy - p.y) * 0.008 })) as Quad);
}

export function insetCorners(width: number, height: number): Quad {
    const [x, y] = [width * 0.05, height * 0.05];
    return [
        { x, y },
        { x: width - x, y },
        { x: width - x, y: height - y },
        { x, y: height - y },
    ];
}

const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The size of the flat page: its longer pair of opposite edges, scaled down to `limit` at most. */
export function pageSize([tl, tr, br, bl]: Quad, limit: number) {
    const width = Math.max(length(tl, tr), length(bl, br));
    const height = Math.max(length(tl, bl), length(tr, br));
    const scale = Math.min(1, limit / Math.max(width, height));
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Coefficients of the perspective transform that takes the flat page's pixels to the photo's. */
export function homography(width: number, height: number, corners: Quad): number[] {
    const flat = [
        [0, 0],
        [width, 0],
        [width, height],
        [0, height],
    ];
    // Eight equations for the eight unknowns, solved by Gauss-Jordan elimination
    const rows = flat.flatMap(([x, y], i) => {
        const { x: u, y: v } = corners[i];
        return [
            [x, y, 1, 0, 0, 0, -u * x, -u * y, u],
            [0, 0, 0, x, y, 1, -v * x, -v * y, v],
        ];
    });
    for (let col = 0; col < 8; col++) {
        let pivot = col;
        for (let row = col + 1; row < 8; row++) if (Math.abs(rows[row][col]) > Math.abs(rows[pivot][col])) pivot = row;
        [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
        for (let row = 0; row < 8; row++) {
            if (row === col) continue;
            const factor = rows[row][col] / rows[col][col];
            for (let k = col; k < 9; k++) rows[row][k] -= factor * rows[col][k];
        }
    }
    return rows.map((row, i) => row[8] / row[i]);
}

export function project([a, b, c, d, e, f, g, h]: number[], x: number, y: number): Point {
    const w = g * x + h * y + 1;
    return { x: (a * x + b * y + c) / w, y: (d * x + e * y + f) / w };
}

/** The page inside `corners` of the photo, as a flat rectangle. */
export function flatten(photo: Raster, corners: Quad, width: number, height: number): Raster {
    const matrix = homography(width, height, corners);
    const out = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const from = project(matrix, x + 0.5, y + 0.5);
            const u = Math.min(Math.max(from.x - 0.5, 0), photo.width - 1);
            const v = Math.min(Math.max(from.y - 0.5, 0), photo.height - 1);
            const [x0, y0] = [Math.floor(u), Math.floor(v)];
            const [x1, y1] = [Math.min(x0 + 1, photo.width - 1), Math.min(y0 + 1, photo.height - 1)];
            const [fx, fy] = [u - x0, v - y0];
            const at = (y * width + x) * 4;
            for (let c = 0; c < 3; c++) {
                const top =
                    photo.data[(y0 * photo.width + x0) * 4 + c] * (1 - fx) +
                    photo.data[(y0 * photo.width + x1) * 4 + c] * fx;
                const bottom =
                    photo.data[(y1 * photo.width + x0) * 4 + c] * (1 - fx) +
                    photo.data[(y1 * photo.width + x1) * 4 + c] * fx;
                out[at + c] = top * (1 - fy) + bottom * fy;
            }
            out[at + 3] = 255;
        }
    }
    return { data: out, width, height };
}
