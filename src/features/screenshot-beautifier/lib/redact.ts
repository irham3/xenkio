import type { Rect, RedactStyle } from '../types';

export interface Pixels {
    data: Uint8ClampedArray;
    width: number;
    height: number;
}

type Rgb = [number, number, number];

export const COVER: Rgb = [23, 24, 28];

/** Mulberry32, seeded by the box position so a box looks the same every time. */
function random(seed: number) {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

type Hidden = (x: number, y: number) => boolean;

/** Middle colour of the given pixels, so a stray letter next to the box does not tint it. */
function median(image: Pixels, points: [number, number][], hidden: Hidden): Rgb | null {
    const channels: [number[], number[], number[]] = [[], [], []];
    for (const [x, y] of points) {
        if (x < 0 || y < 0 || x >= image.width || y >= image.height || hidden(x, y)) continue;
        const at = (y * image.width + x) * 4;
        channels.forEach((values, i) => values.push(image.data[at + i]));
    }
    if (channels[0].length === 0) return null;
    return channels.map((values) => values.sort((a, b) => a - b)[values.length >> 1]) as Rgb;
}

/** Whole pixels the box touches, inside the picture. */
export function pixelBounds(rect: Rect, width: number, height: number) {
    const left = Math.max(0, Math.floor(rect.x));
    const top = Math.max(0, Math.floor(rect.y));
    const right = Math.min(width, Math.ceil(rect.x + rect.width));
    const bottom = Math.min(height, Math.ceil(rect.y + rect.height));
    return { left, top, right, bottom };
}

/**
 * Overwrites every pixel under every box. Nothing is computed from what was there: a real blur or
 * mosaic of text can be worked back, so the "blur" is painted from the colours just outside the box
 * plus smudges made from random numbers.
 */
export function destroyRegions(image: Pixels, rects: Rect[], style: RedactStyle, paint: Rect[] = rects) {
    const bounds = rects.map((rect) => pixelBounds(rect, image.width, image.height));
    // A colour under any box, even one not painted over yet, must never be sampled.
    const hidden: Hidden = (x, y) => bounds.some((b) => x >= b.left && x < b.right && y >= b.top && y < b.bottom);
    for (const rect of paint) destroy(image, pixelBounds(rect, image.width, image.height), style, hidden);
}

function destroy(image: Pixels, bounds: ReturnType<typeof pixelBounds>, style: RedactStyle, hidden: Hidden) {
    const { left, top, right, bottom } = bounds;
    const width = right - left;
    const height = bottom - top;
    if (width <= 0 || height <= 0) return;

    if (style === 'solid') {
        for (let y = top; y < bottom; y++) {
            for (let x = left; x < right; x++) image.data.set([...COVER, 255], (y * image.width + x) * 4);
        }
        return;
    }

    const cell = Math.max(4, Math.round(height / 2));
    const columns = Math.ceil(width / cell);
    // Colours just above and below each column, with the sides as a fallback.
    const side = median(
        image,
        Array.from({ length: height }, (_, i): [number, number][] => [
            [left - 2, top + i],
            [right + 1, top + i],
        ]).flat(),
        hidden,
    ) ?? [128, 128, 128];
    const edge = (y: number) =>
        Array.from(
            { length: columns },
            (_, column) =>
                median(
                    image,
                    Array.from({ length: cell }, (_, i): [number, number] => [left + column * cell + i, y]),
                    hidden,
                ) ?? side,
        );
    const above = edge(top - 2);
    const below = edge(bottom + 1);

    const next = random(left * 73856093 + top * 19349663 + width);
    const blobs = Array.from({ length: Math.ceil((width / height) * 3) + 2 }, () => ({
        x: next() * width,
        y: height * (0.3 + next() * 0.4),
        radius: height * (0.2 + next() * 0.25),
        strength: 0.12 + next() * 0.3,
    }));

    for (let y = 0; y < height; y++) {
        const down = height === 1 ? 0 : y / (height - 1);
        for (let x = 0; x < width; x++) {
            const position = Math.min(columns - 1, Math.max(0, x / cell - 0.5));
            const first = Math.floor(position);
            const second = Math.min(columns - 1, first + 1);
            const along = position - first;
            let ink = 0;
            for (const blob of blobs) {
                const distance = Math.hypot((x - blob.x) / 1.6, y - blob.y) / blob.radius;
                if (distance < 1) ink = Math.max(ink, blob.strength * (1 - distance * distance));
            }
            const at = ((top + y) * image.width + left + x) * 4;
            const base = [0, 1, 2].map((i) => {
                const a = above[first][i] + (above[second][i] - above[first][i]) * along;
                const b = below[first][i] + (below[second][i] - below[first][i]) * along;
                return a + (b - a) * down;
            });
            // Dark smudges on a light background, light ones on a dark background.
            const target = base[0] * 0.3 + base[1] * 0.6 + base[2] * 0.1 > 128 ? 0 : 255;
            for (let i = 0; i < 3; i++) image.data[at + i] = base[i] + (target - base[i]) * ink;
            image.data[at + 3] = 255;
        }
    }
}
