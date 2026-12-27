import { boxBlur, depthInside, shrink, type Pixels } from './clean-edges';
import { findOutside, gapReach } from './outside';

/**
 * Finds what is wrong with a cut-out, and what a single click should change, from the photo and the cut-out alone.
 * It works on a small copy of both, so an answer comes while the pointer is still there.
 */

/** Longest side of the small copy. */
export const GUIDE_SIDE = 1024;
/** Opacity, out of 255, from which a pixel is part of the cut-out. */
const SOLID = 128;
/** Opacity below which a pixel inside the subject looks see-through. */
const FADED = 230;
/** Opacity from which a faint smudge shows on a coloured background. */
const HAZE = 6;
/** A separate piece at least this big, next to the largest one, is a second subject and not a leftover. */
const SECOND_SUBJECT = 0.1;
/** Colour difference, out of 255, up to which an opening shows the same thing as the area around the subject. */
const SEEN_THROUGH = 14;
/** Fewer pixels than this in the small copy cannot be seen. */
const SMALLEST_FLAW = 24;
/** Share of the picture above which one restored part beside the subject is taken for the backdrop. */
const BACKDROP_SHARE = 0.12;
/** How far around a click, in pixels, its colour is read. */
const CLICK_REACH = 4;
/** Colours that differ by less than this, out of 255, are one flat area. */
const FLAT = 8;
/** Soft edges reach this many pixels past what was marked. */
const SOFT = 2;

export interface Guide {
    width: number;
    height: number;
    /** The photo, RGBA. */
    photo: Uint8ClampedArray;
    /** Opacity of the cut-out, one byte per pixel. */
    alpha: Uint8Array;
}

export interface Flaws {
    /** 255 where a part of the subject went missing. */
    missing: Uint8Array;
    missingCount: number;
    /** 255 where some of the background stayed. */
    leftover: Uint8Array;
    leftoverCount: number;
    /** 255 for every see-through place inside the outline, openings included. */
    hollow: Uint8Array;
    hollowPixels: number;
}

/** The small copy of a cut-out that still holds the photo's colours under its transparent parts. */
export function toGuide(picture: Pixels): Guide {
    const scale = Math.min(1, GUIDE_SIDE / Math.max(picture.width, picture.height));
    const width = Math.max(1, Math.round(picture.width * scale));
    const height = Math.max(1, Math.round(picture.height * scale));
    const [red, green, blue, opacity] = shrink(picture, width, height);
    const photo = new Uint8ClampedArray(width * height * 4);
    red.forEach((value, i) => photo.set([value * 255, green[i] * 255, blue[i] * 255, 255], i * 4));
    return { width, height, photo, alpha: Uint8Array.from(opacity, (value) => Math.round(value * 255)) };
}

/** Groups touching pixels. Returns the pixels of each group. */
export function patches(candidate: (i: number) => boolean, width: number, height: number): number[][] {
    const seen = new Uint8Array(width * height);
    const groups: number[][] = [];
    for (let start = 0; start < seen.length; start++) {
        if (seen[start] || !candidate(start)) continue;
        const group = [start];
        seen[start] = 1;
        for (let next = 0; next < group.length; next++) {
            const i = group[next];
            const x = i % width;
            for (const n of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
                if (n < 0 || n >= seen.length || seen[n] || !candidate(n)) continue;
                seen[n] = 1;
                group.push(n);
            }
        }
        groups.push(group);
    }
    return groups;
}

function meanColour(photo: Uint8ClampedArray, pixels: number[]): number[] {
    const sum = [0, 0, 0];
    for (const i of pixels) for (let c = 0; c < 3; c++) sum[c] += photo[i * 4 + c];
    return sum.map((value) => value / Math.max(1, pixels.length));
}

/** The area around the subject close to a patch, which an opening such as a bent arm would show. */
function nearbyOutside(patch: number[], outside: Float32Array, width: number, height: number): number[] {
    const xs = patch.map((i) => i % width);
    const ys = patch.map((i) => Math.floor(i / width));
    const range = (values: number[], limit: number) => {
        const [low, high] = values.reduce(([a, b], v) => [Math.min(a, v), Math.max(b, v)], [limit, 0]);
        const margin = Math.max(16, high - low);
        return [Math.max(0, low - margin), Math.min(limit - 1, high + margin)];
    };
    const [left, right] = range(xs, width);
    const [top, bottom] = range(ys, height);
    const found: number[] = [];
    const everywhere = () => Array.from(outside.keys()).filter((i) => outside[i] === 1);
    for (let y = top; y <= bottom; y += 2)
        for (let x = left; x <= right; x += 2) if (outside[y * width + x]) found.push(y * width + x);
    return found.length > 0 ? found : everywhere();
}

/** Marks the pixels, and those within the soft edge that `allowed` lets in. */
function grow(pixels: Iterable<number>, { width, height }: Guide, allowed: (i: number) => boolean): Uint8Array {
    const rest = new Float32Array(width * height).fill(1);
    for (const i of pixels) rest[i] = 0;
    const distance = depthInside(rest, width, height);
    return Uint8Array.from(distance, (d, i) => (d === 0 || (d <= SOFT && allowed(i)) ? 255 : 0));
}

/**
 * Looks for holes inside the subject and scraps outside it. Given the `first` check of a cut-out, it only reports
 * flaws that were there then, and not what was changed on purpose since.
 */
export function findFlaws(guide: Guide, first?: Flaws): Flaws {
    const { width, height, photo, alpha } = guide;
    const outside = findOutside(
        new Float32Array(alpha.length).map((_, i) => (alpha[i] < SOLID ? 1 : 0)),
        width,
        height,
    );
    const depth = depthInside(
        outside.map((value) => 1 - value),
        width,
        height,
    );
    // The outer few pixels are the soft edge of the cut-out itself.
    const holes = patches((i) => alpha[i] < FADED && depth[i] > SOFT + 1, width, height).filter(
        (patch) => patch.length >= SMALLEST_FLAW,
    );
    const wasThere = (patch: number[], marks?: Uint8Array) =>
        !marks || patch.filter((i) => marks[i] > 0).length * 2 >= patch.length;
    const missing = holes.filter((patch) => {
        if (!wasThere(patch, first?.missing)) return false;
        const around = nearbyOutside(patch, outside, width, height);
        const [here, there] = [meanColour(photo, patch), meanColour(photo, around)];
        return Math.max(...here.map((value, c) => Math.abs(value - there[c]))) > SEEN_THROUGH;
    });

    const pieces = patches((i) => alpha[i] >= SOLID, width, height);
    const largest = pieces.reduce((most, piece) => Math.max(most, piece.length), 0);
    const elsewhere = new Float32Array(alpha.length).fill(1);
    const strays = new Uint8Array(alpha.length);
    const solid = new Float32Array(alpha.length).fill(1);
    holes.forEach((patch) => patch.forEach((i) => (solid[i] = 0)));
    const fromHole = depthInside(solid, width, height);
    for (const piece of pieces) {
        const second = piece.length >= largest * SECOND_SUBJECT;
        // A loose line along a face that went missing belongs to the face.
        const besideHole = piece.some((i) => fromHole[i] <= gapReach(width, height) + SOFT);
        piece.forEach((i) => (second || besideHole ? (elsewhere[i] = 0) : (strays[i] = 1)));
    }
    const fromSubject = depthInside(elsewhere, width, height);
    const isScrap = (i: number) =>
        strays[i] === 1 || (outside[i] === 1 && alpha[i] >= HAZE && fromSubject[i] > gapReach(width, height));
    const scraps =
        largest === 0
            ? []
            : patches(isScrap, width, height).filter(
                  (patch) => patch.length >= SMALLEST_FLAW && wasThere(patch, first?.leftover),
              );

    const inside = (i: number) => outside[i] === 0;
    const mark = (groups: number[][], allowed: (i: number) => boolean) => grow(groups.flat(), guide, allowed);
    return {
        missing: mark(missing, inside),
        missingCount: missing.length,
        leftover: mark(scraps, (i) => elsewhere[i] === 1),
        leftoverCount: scraps.length,
        hollow: mark(holes, inside),
        hollowPixels: holes.reduce((sum, patch) => sum + patch.length, 0),
    };
}

export interface ClickFix {
    mode: 'erase' | 'restore';
    /** How strongly each pixel of the small copy changes, 0 to 255. */
    mask: Uint8Array;
}

export interface ClickOptions {
    /** Colour difference, out of 255, that still belongs to the clicked part. */
    range: number;
    /** Takes the colour in the whole picture, not only where it touches the click. */
    everywhere: boolean;
    /** Leave out to let the clicked spot decide. */
    only?: 'erase' | 'restore';
}

/** The pixels around one, nearest first. */
function neighbourhood(i: number, width: number, height: number, reach = CLICK_REACH): number[] {
    const [x, y] = [i % width, Math.floor(i / width)];
    const steps = Array.from({ length: 2 * reach + 1 }, (_, d) => d - reach);
    return steps
        .flatMap((dy) => steps.map((dx) => ({ dx, dy })))
        .filter(({ dx, dy }) => x + dx >= 0 && x + dx < width && y + dy >= 0 && y + dy < height)
        .sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))
        .map(({ dx, dy }) => i + dy * width + dx);
}

/** The first of these pixels that differs least from the ones beside it. */
function flattest(photo: Uint8ClampedArray, pixels: number[], width: number, height: number): number {
    const unevenness = (i: number) => {
        const beside = neighbourhood(i, width, height, 1);
        const spread = [0, 1, 2].map((c) => {
            const values = beside.map((n) => photo[n * 4 + c]);
            return Math.max(...values) - Math.min(...values);
        });
        return Math.max(...spread);
    };
    const scored = pixels.map((i) => ({ i, score: Math.max(FLAT, unevenness(i)) }));
    return scored.reduce((best, next) => (next.score < best.score ? next : best)).i;
}

/**
 * What a click changes: a see-through spot brings back the part it belongs to, a solid spot takes that part away. The
 * part is everything of a similar colour around the click, up to the nearest line or edge.
 */
export function fixAt(guide: Guide, flaws: Flaws, x: number, y: number, options: ClickOptions): ClickFix | null {
    const { width, height, photo, alpha } = guide;
    const { range, everywhere, only } = options;
    const total = width * height;
    if (x < 0 || y < 0 || x >= width || y >= height) return null;
    const clicked = Math.floor(y) * width + Math.floor(x);

    for (const [mode, marked] of [
        ['restore', flaws.missing],
        ['erase', flaws.leftover],
    ] as const) {
        if (!marked[clicked] || everywhere || (only && only !== mode)) continue;
        const patch = patches((i) => marked[i] > 0, width, height).find((group) => group.includes(clicked)) ?? [];
        return { mode, mask: grow(patch, guide, () => false) };
    }

    const mode = only ?? (alpha[clicked] < SOLID ? 'restore' : 'erase');
    // Nobody aims at a line one pixel wide, so a click on one means the flat area it runs through.
    const seed = flattest(photo, neighbourhood(clicked, width, height), width, height);
    const colour = meanColour(photo, neighbourhood(seed, width, height, 1));
    const difference = (i: number) => Math.max(...colour.map((value, c) => Math.abs(photo[i * 4 + c] - value)));
    const same = new Float32Array(total).map((_, i) =>
        (mode === 'erase' ? alpha[i] >= SOLID : alpha[i] < FADED) && difference(i) <= range ? 1 : 0,
    );
    // Without a clear choice, a click beside the subject must not bring the backdrop back.
    const isBackdrop = (count: number) =>
        !only && mode === 'restore' && !flaws.hollow[clicked] && count > total * BACKDROP_SHARE;
    if (everywhere) {
        if (isBackdrop(same.reduce((sum, value) => sum + value, 0))) return null;
        return { mode, mask: Uint8Array.from(same, (value) => value * 255) };
    }
    same[seed] = 1;

    // A disc that fits where the click was keeps the part from running out through a gap in a line.
    const room = depthInside(same, width, height);
    const reach = Math.min(gapReach(width, height), room[seed] * 0.6);
    const rolled = patches((i) => room[i] > reach, width, height).find((group) => group.includes(seed)) ?? [seed];
    const away = new Float32Array(total).fill(1);
    rolled.forEach((i) => (away[i] = 0));
    const fromDisc = depthInside(away, width, height);
    const part = new Float32Array(total).map((_, i) => (same[i] && fromDisc[i] <= Math.max(1, reach) ? 1 : 0));

    if (isBackdrop(part.reduce((sum, value) => sum + value, 0))) return null;

    // Specks of another shade inside the part go with it.
    for (const speck of patches((i) => !part[i], width, height))
        if (speck.length <= SMALLEST_FLAW) speck.forEach((i) => (part[i] = 1));

    const rest = depthInside(
        part.map((value) => 1 - value),
        width,
        height,
    );
    const mask = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
        if (part[i]) mask[i] = 255;
        else if (rest[i] <= SOFT) {
            // At the edge a pixel mixes the part with the line next to it, and only its share of the part changes.
            const px = i % width;
            let strongest = range;
            for (let dy = -SOFT; dy <= SOFT; dy++)
                for (let dx = -SOFT; dx <= SOFT; dx++) {
                    const n = i + dy * width + dx;
                    if (px + dx >= 0 && px + dx < width && n >= 0 && n < total)
                        strongest = Math.max(strongest, difference(n));
                }
            mask[i] = Math.round(255 * Math.max(0, 1 - difference(i) / Math.max(1, strongest)));
        }
    }
    return { mode, mask };
}

/** Part of the brush's colour range that a step between neighbours may take. */
const EDGE_STEP = 0.75;

/** The part of a round brush, in the small copy, that has the colour under its centre. */
export function brushTouch(guide: Guide, x: number, y: number, radius: number, range: number): number[] {
    const { width, height, photo } = guide;
    const centre =
        Math.min(height - 1, Math.max(0, Math.floor(y))) * width + Math.min(width - 1, Math.max(0, Math.floor(x)));
    const apart = (a: number, b: number) =>
        Math.max(
            Math.abs(photo[a * 4] - photo[b * 4]),
            Math.abs(photo[a * 4 + 1] - photo[b * 4 + 1]),
            Math.abs(photo[a * 4 + 2] - photo[b * 4 + 2]),
        );
    const touched = [centre];
    const seen = new Set(touched);
    for (let next = 0; next < touched.length; next++) {
        const i = touched[next];
        const px = i % width;
        for (const n of [px > 0 ? i - 1 : -1, px < width - 1 ? i + 1 : -1, i - width, i + width]) {
            if (n < 0 || n >= width * height || seen.has(n)) continue;
            if (Math.hypot((n % width) - x, Math.floor(n / width) - y) > radius) continue;
            if (apart(n, centre) > range || apart(n, i) > range * EDGE_STEP) continue;
            seen.add(n);
            touched.push(n);
        }
    }
    return touched;
}

const ramp = (from: number, to: number, value: number) => {
    const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
    return t * t * (3 - 2 * t);
};

/** The brightest value within `radius`, in both directions. */
function brightest(plane: Float32Array, width: number, height: number, radius: number): Float32Array {
    const along = (source: Float32Array, step: number, position: (i: number) => number, length: number) =>
        source.map((value, i) => {
            const at = position(i);
            let most = value;
            for (let d = Math.max(-radius, -at); d <= Math.min(radius, length - 1 - at); d++)
                most = Math.max(most, source[i + d * step]);
            return most;
        });
    const rows = along(plane, 1, (i) => i % width, width);
    return along(rows, width, (i) => Math.floor(i / width), height);
}

/**
 * Keeps the lines of a picture and makes the colour between them transparent. A line is darker than what surrounds it;
 * a black area wider than any line stays too. `picture` holds the photo's colours with the cut-out's opacity.
 */
export function keepLines(picture: Pixels): void {
    const { data, width, height } = picture;
    const scale = Math.min(1, GUIDE_SIDE / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const radius = Math.max(3, Math.round(0.01 * Math.max(w, h)));
    const fill = shrink(picture, w, h)
        .slice(0, 3)
        .map((plane) => boxBlur(brightest(plane, w, h, radius), w, h, Math.ceil(radius / 2)));
    const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;
    for (let y = 0, i = 0; y < height; y++) {
        const row = Math.min(h - 1, Math.floor((y * h) / height)) * w;
        for (let x = 0; x < width; x++, i += 4) {
            if (data[i + 3] === 0) continue;
            const at = row + Math.min(w - 1, Math.floor((x * w) / width));
            const paper = Math.max(0.02, luma(fill[0][at], fill[1][at], fill[2][at]));
            const own = luma(data[i], data[i + 1], data[i + 2]) / 255;
            const ink = Math.max(ramp(0.1, 0.6, (paper - own) / paper), 1 - ramp(0.15, 0.3, own));
            data[i + 3] = Math.round(data[i + 3] * ink);
            if (ink === 0) continue;
            for (let c = 0; c < 3; c++)
                data[i + c] = Math.min(
                    255,
                    Math.max(0, Math.round((data[i + c] - (1 - ink) * 255 * fill[c][at]) / ink)),
                );
        }
    }
}
