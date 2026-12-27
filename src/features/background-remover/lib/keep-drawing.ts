import { depthInside, type Pixels } from './clean-edges';
import { findOutside, gapReach } from './outside';
import { findFlaws, patches, toGuide } from './smart-fix';

/**
 * Brings back the inside of a drawing. The models learned from photos, so in line art they keep the ink and drop the
 * paper-coloured skin, hair and clothes between the lines. On a plain backdrop the picture itself tells where the
 * subject ends: whatever cannot be reached from the corners without crossing a line belongs to it.
 */

/** Largest difference in any channel, out of 255, that still counts as the backdrop. */
const SAME_COLOUR = 10;
/** Part of the frame that must show the backdrop's colour before it counts as plain. */
const PLAIN_FRAME = 0.7;
/** The same for a cut-out that only needs tidying, where a subject may touch several sides. */
const CROPPED_FRAME = 0.45;
/** Below this mean opacity inside the outline, the model hollowed the subject out. */
const HOLLOW = 0.5;
/** Difference from the backdrop, out of 255, from which a pixel counts as ink. */
const INK = 64;
/** Part of the outline that must be ink the model kept. */
const INKED_OUTLINE = 0.8;
/** A backdrop drawn by a computer varies by no more than this. */
const EVEN = 2;
/** Opacity below which a pixel in the middle of the subject lets the page through. */
const FADED = 230;
/** Step up to which a pixel still belongs to a pocket of backdrop, and the step its middle pixel may have. */
const POCKET_EDGE = 40;
const FLAT_POCKET = 8;
/** A pocket has at least this many pixels and takes at most this share of the picture. */
const SMALLEST_POCKET = 24;
const LARGEST_POCKET = 0.001;
/** Roundness from which a white spot is taken for an eye or a dot. */
const ROUND = 0.85;
/** Difference, out of 255, up to which a subject's own white is easily taken for the backdrop. */
const NEAR_BACKDROP = 14;
/** Part of an area that must have one colour before that colour is trusted. */
const ONE_TONE = 0.7;
/** Largest share of the picture a highlight takes. */
const LARGEST_HIGHLIGHT = 0.01;
/** Distance, in pixels, of the ring around a spot that is looked at. Closer in, the edge is still a mix. */
const RING = [3, 9] as const;
/** Colour spread in the ring up to which it is one flat colour. */
const ONE_COLOUR = 8;
/** Largest bend between three pixels in a row of artwork drawn by a computer. A photo has more noise. */
const NOISELESS = 2;
/** Opacity from which the model is in doubt about a closed spot, which then stays: losing a part is worse. */
const DOUBT = 32;
/** Opacity above which a trace of backdrop can be seen. */
const HAZE = 6;
/** Pixels next to a dropped colour that belong to its edge. */
const SOFT_EDGE = 3;
/** Largest part of the cut-out that is cleared as scraps of backdrop. */
const LARGEST_SCRAPS = 0.1;
/** Smallest step between two pixels that is a slope and not noise. */
const SLOPE = 4;

function frameIndexes(width: number, height: number): number[] {
    const frame: number[] = [];
    for (let x = 0; x < width; x++) frame.push(x, (height - 1) * width + x);
    for (let y = 1; y < height - 1; y++) frame.push(y * width, y * width + width - 1);
    return frame;
}

/**
 * Makes the outer side of the outline as transparent as the backdrop mixed into it. Going inwards the ink gets stronger
 * up to a peak, and a pixel holds as much ink as its share of that peak. Behind the peak the subject's own colour starts.
 */
function softenOutline(
    alpha: Float32Array,
    depth: Float32Array,
    difference: (i: number) => number,
    width: number,
    height: number,
) {
    const reach = gapReach(width, height);
    const rim: number[] = [];
    depth.forEach((d, i) => {
        if (d > 0 && d <= reach) rim.push(i);
    });
    rim.sort((a, b) => depth[a] - depth[b]);
    const around = (i: number) => {
        const x = i % width;
        return [-1, 0, 1].flatMap((dy) =>
            [-1, 0, 1]
                .filter((dx) => x + dx >= 0 && x + dx < width)
                .map((dx) => i + dy * width + dx)
                .filter((n) => n >= 0 && n < width * height),
        );
    };
    /** The strongest ink between a pixel and the outside. */
    const passed = new Map<number, number>();
    for (const i of rim) {
        const before = around(i).filter((n) => depth[n] < depth[i]);
        passed.set(i, Math.max(difference(i), ...before.map((n) => passed.get(n) ?? 0)));
    }
    const peak = new Map<number, number>();
    for (const i of rim.reverse()) {
        const own = difference(i);
        // The faint foot of a blurred line rises too slowly to tell from noise by its step alone.
        const step = own <= 2 * SAME_COLOUR ? 0 : SLOPE;
        const rising = around(i).filter((n) => depth[n] > depth[i] && difference(n) > own + step);
        const top = Math.max(own, ...rising.map((n) => peak.get(n) ?? difference(n)));
        peak.set(i, top);
        if ((passed.get(i) ?? 0) > own + SLOPE) continue;
        const speck = depth[i] <= 2 && own > SAME_COLOUR && own <= 2 * SAME_COLOUR && top === own;
        alpha[i] = speck ? own / INK : own / Math.max(1, top);
    }
    // A single pixel left standing on its own is noise from the picture's compression.
    for (const i of rim) {
        if (depth[i] > 2) continue;
        const beside = around(i).filter((n) => n !== i);
        alpha[i] = Math.min(alpha[i], Math.max(...beside.map((n) => alpha[n])));
    }
}

/** The colour most of the frame has, or null when there is no single one. */
function plainBackdrop({ data, width, height }: Pixels, tolerance: number, share: number): number[] | null {
    const frame = frameIndexes(width, height);
    const middle = Math.floor(frame.length / 2);
    const colour = [0, 1, 2].map((c) => frame.map((i) => data[i * 4 + c]).sort((a, b) => a - b)[middle]);
    const same = frame.filter((i) => colour.every((value, c) => Math.abs(data[i * 4 + c] - value) <= tolerance));
    return same.length < frame.length * share ? null : colour;
}

const saturation = (data: Pixels['data'], i: number) =>
    Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) - Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);

const differenceFrom =
    ({ data }: Pixels, colour: number[]) =>
    (i: number) =>
        Math.max(
            Math.abs(data[i * 4] - colour[0]),
            Math.abs(data[i * 4 + 1] - colour[1]),
            Math.abs(data[i * 4 + 2] - colour[2]),
        );

/** Sets a pixel's opacity and takes the backdrop's share out of its colour. */
function setOpacity({ data }: Pixels, i: number, opacity: number, backdrop: number[]) {
    data[i * 4 + 3] = Math.round(255 * opacity);
    if (opacity === 0 || opacity === 1) return;
    for (let c = 0; c < 3; c++) {
        const own = (data[i * 4 + c] - (1 - opacity) * backdrop[c]) / opacity;
        data[i * 4 + c] = Math.min(255, Math.max(0, Math.round(own)));
    }
}

/** Fills the subject in place. Returns false, with the picture untouched, when it is not a hollowed-out drawing. */
export function keepDrawing(picture: Pixels): boolean {
    const { data, width, height } = picture;
    const backdrop = plainBackdrop(picture, SAME_COLOUR, PLAIN_FRAME);
    if (!backdrop) return false;
    const total = width * height;
    const difference = differenceFrom(picture, backdrop);
    const outside = findOutside(
        new Float32Array(total).map((_, i) => (difference(i) <= SAME_COLOUR ? 1 : 0)),
        width,
        height,
    );
    const alpha = outside.map((value) => 1 - value);
    const depth = depthInside(alpha, width, height);
    // Ink the model kept. Things it left out on purpose, such as a shadow or a second object, have none.
    const fromInk = depthInside(
        alpha.map((_, i) => (difference(i) >= INK && data[i * 4 + 3] >= 128 ? 0 : 1)),
        width,
        height,
    );
    let size = 0;
    let kept = 0;
    let outline = 0;
    let inked = 0;
    for (let i = 0; i < total; i++) {
        if (outside[i]) continue;
        size++;
        kept += data[i * 4 + 3] / 255;
        if (depth[i] > 1) continue;
        outline++;
        if (fromInk[i] <= gapReach(width, height)) inked++;
    }
    if (outline === 0 || kept / size > HOLLOW || inked / outline < INKED_OUTLINE) return false;

    softenOutline(alpha, depth, difference, width, height);
    alpha.forEach((opacity, i) => setOpacity(picture, i, opacity, backdrop));
    return true;
}

/** Share of a patch that a disc of the same size covers: 1 for a disc, less for a shape with corners. */
function roundness(patch: number[], width: number): number {
    const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
    const [x, y] = [mean(patch.map((i) => i % width)), mean(patch.map((i) => Math.floor(i / width)))];
    const radius = Math.sqrt(patch.length / Math.PI);
    return patch.filter((i) => Math.hypot((i % width) - x, Math.floor(i / width) - y) <= radius).length / patch.length;
}

/** The pixels a few steps outside a patch. */
function ringAround(patch: number[], width: number, height: number): number[] {
    const [near, far] = RING;
    const xs = patch.map((i) => i % width);
    const ys = patch.map((i) => Math.floor(i / width));
    const range = (values: number[], limit: number) => {
        const [low, high] = values.reduce(([a, b], value) => [Math.min(a, value), Math.max(b, value)], [limit, 0]);
        return [Math.max(1, low - far - 1), Math.min(limit - 2, high + far + 1)];
    };
    const [left, right] = range(xs, width);
    const [top, bottom] = range(ys, height);
    const boxWidth = right - left + 1;
    const away = new Float32Array(boxWidth * (bottom - top + 1)).fill(1);
    patch.forEach((_, n) => (away[(ys[n] - top) * boxWidth + xs[n] - left] = 0));
    const distance = depthInside(away, boxWidth, bottom - top + 1);
    const ring: number[] = [];
    distance.forEach((d, i) => {
        if (d > near && d <= far) ring.push((Math.floor(i / boxWidth) + top) * width + (i % boxWidth) + left);
    });
    return ring;
}

const quantile = (values: number[], share: number) =>
    [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * share))];

/**
 * Tells whether a round spot in the backdrop's colour is a hole or part of the picture. In one flat, strong colour it is
 * a hole punched through a logo. On a surface shaded in grey it is a highlight. Null when the surroundings do not tell: a
 * white face inside a black line looks the same as the inside of a letter, and a colour gradient may be a logo.
 */
function judgeSpot(picture: Pixels, spot: number[], outside: Float32Array): 'hole' | 'highlight' | null {
    const { data, width, height } = picture;
    if (roundness(spot, width) < ROUND) return null;
    const own = new Set(spot);
    const ring = ringAround(spot, width, height);
    // Beside the outside, or around a pupil, the ring says nothing about the surface the spot is on.
    if (ring.length === 0 || ring.some((i) => outside[i] === 1 || own.has(i))) return null;
    const channel = (c: number) => ring.map((i) => data[i * 4 + c]);
    const colour = [0, 1, 2].map((c) => quantile(channel(c), 0.5));
    const isStrong = Math.max(...colour) - Math.min(...colour) >= INK;
    if (quantile(ring.map(differenceFrom(picture, colour)), 0.9) <= ONE_COLOUR) return isStrong ? 'hole' : null;
    if (isStrong || spot.length > width * height * LARGEST_HIGHLIGHT) return null;
    const bends = ring.map((i) => Math.abs(2 * data[i * 4 + 1] - data[i * 4 - 3] - data[i * 4 + 5]));
    return quantile(bends, 0.5) <= NOISELESS ? 'highlight' : null;
}

/** Makes areas opaque with their soft edge, which the model made see-through as well. */
function makeSolid({ data, width, height }: Pixels, areas: number[][]) {
    if (areas.length === 0) return;
    const away = new Float32Array(width * height).fill(1);
    for (const area of areas) area.forEach((i) => (away[i] = 0));
    depthInside(away, width, height).forEach((distance, i) => {
        if (distance <= SOFT_EDGE) data[i * 4 + 3] = 255;
    });
}

/**
 * Brings back large closed areas in one tone that is almost the backdrop's, such as an off-white belly on white. Seen
 * through an opening, a perfectly even backdrop would have exactly its own colour. A shadow has no single tone.
 */
function restoreOwnWhite(picture: Pixels, outside: Float32Array, difference: (i: number) => number) {
    const { width, height } = picture;
    const isNear = (i: number) => outside[i] === 0 && difference(i) > EVEN && difference(i) <= NEAR_BACKDROP;
    const own = patches(isNear, width, height).filter((area) => {
        if (area.length <= width * height * LARGEST_POCKET) return false;
        const tone = quantile(area.map(difference), 0.5);
        return area.filter((i) => Math.abs(difference(i) - tone) <= 1).length >= area.length * ONE_TONE;
    });
    makeSolid(picture, own);
}

/** Makes every closed spot in the backdrop's colour either a hole, marked as outside, or solid. Returns how many solid pixels became a hole. */
function settleSpots(picture: Pixels, outside: Float32Array, difference: (i: number) => number): number {
    const { data, width, height } = picture;
    const solid: number[][] = [];
    const spots = patches((i) => outside[i] === 0 && difference(i) <= EVEN, width, height).filter(
        (spot) =>
            spot.length >= SMALLEST_POCKET &&
            !spot.some((i) => [i - 1, i + 1, i - width, i + width].some((next) => outside[next] === 1)),
    );
    let opened = 0;
    for (const spot of spots) {
        const opacity = quantile(
            spot.map((i) => data[i * 4 + 3]),
            0.5,
        );
        const kind = judgeSpot(picture, spot, outside) ?? (opacity < DOUBT ? 'hole' : 'highlight');
        if (kind === 'highlight') solid.push(spot);
        else {
            opened += spot.filter((i) => data[i * 4 + 3] >= 128).length;
            spot.forEach((i) => (outside[i] = 1));
        }
    }
    makeSolid(picture, solid);
    return opened;
}

/** Marks backdrop as outside where a narrow notch, or parts that touch, kept the disc from reaching it. */
function openTrappedBackdrop(
    outside: Float32Array,
    difference: (i: number) => number,
    width: number,
    height: number,
    withPockets: boolean,
) {
    const reach = gapReach(width, height);
    const isBackdrop = (i: number) => outside[i] === 0 && difference(i) <= EVEN;
    const depth = depthInside(
        outside.map((_, i) => (isBackdrop(i) ? 1 : 0)),
        width,
        height,
    );
    const beside = (i: number) => [i - 1, i + 1, i - width, i + width].some((next) => outside[next] === 1);
    // A white shirt with a gap in its outline is wide somewhere, a notch is not.
    const notches = patches(isBackdrop, width, height).filter(
        (patch) => patch.some(beside) && patch.every((i) => depth[i] <= reach),
    );
    const middle = (patch: number[]) => quantile(patch.map(difference), 0.5);
    // Between parts that touch, the backdrop is flat and has corners. An eye is round and a highlight fades out.
    const pockets = withPockets
        ? patches((i) => outside[i] === 0 && difference(i) <= POCKET_EDGE, width, height).filter(
              (patch) =>
                  patch.length >= SMALLEST_POCKET &&
                  patch.length <= width * height * LARGEST_POCKET &&
                  !patch.some(beside) &&
                  middle(patch) <= FLAT_POCKET &&
                  roundness(patch, width) < ROUND,
          )
        : [];
    for (const patch of [...notches, ...pockets]) patch.forEach((i) => (outside[i] = 1));
}

/** Brings back holes that do not show the backdrop. */
function restoreMissing(picture: Pixels) {
    const { data, width, height } = picture;
    const guide = toGuide(picture);
    const { missing } = findFlaws(guide);
    for (let i = 0; i < width * height; i++) {
        const x = Math.floor(((i % width) * guide.width) / width);
        const y = Math.floor((Math.floor(i / width) * guide.height) / height);
        data[i * 4 + 3] = Math.max(data[i * 4 + 3], missing[y * guide.width + x]);
    }
}

/**
 * Corrects a cut-out from a plain backdrop that is right for the most part: brings back what was dropped inside the
 * subject, and clears scraps of a perfectly even backdrop that stayed in its corners, as happens with logos.
 */
export function tidyPlainBackdrop(picture: Pixels): void {
    const { data, width, height } = picture;
    const total = width * height;
    if (!plainBackdrop(picture, SAME_COLOUR, CROPPED_FRAME)) return;

    const even = plainBackdrop(picture, EVEN, CROPPED_FRAME);
    if (!even) {
        restoreMissing(picture);
        return;
    }
    const difference = differenceFrom(picture, even);
    const outside = findOutside(
        new Float32Array(total).map((_, i) => (difference(i) <= EVEN ? 1 : 0)),
        width,
        height,
    );
    // On a full, even frame a strong colour is part of the subject. A shadow is grey, so it does not count.
    const isWholeFrame = plainBackdrop(picture, EVEN, PLAIN_FRAME) !== null;
    if (isWholeFrame) restoreOwnWhite(picture, outside, difference);
    restoreMissing(picture);
    openTrappedBackdrop(outside, difference, width, height, isWholeFrame);
    const opened = isWholeFrame ? settleSpots(picture, outside, difference) : 0;
    const isDropped = (i: number) =>
        isWholeFrame &&
        outside[i] === 0 &&
        data[i * 4 + 3] < FADED &&
        difference(i) >= INK &&
        saturation(data, i) >= INK;
    let subject = 0;
    let scraps = 0;
    const open = new Float32Array(total).fill(1);
    for (let i = 0; i < total; i++) {
        // Haze next to a scrap goes with it, but only solid pixels tell how large the scraps are.
        if (outside[i] === 1 && data[i * 4 + 3] >= HAZE) open[i] = 0;
        if (data[i * 4 + 3] < 128) continue;
        subject++;
        if (outside[i] === 1) scraps++;
    }
    // More than this is a white subject on white, where the model sees more than the colour tells.
    const reach = gapReach(width, height);
    // Thinner than this it is only the soft edge of what was kept.
    const droppedDepth = depthInside(
        new Float32Array(total).map((_, i) => (isDropped(i) ? 1 : 0)),
        width,
        height,
    );
    const hasDropped = droppedDepth.some((depth) => depth > reach);
    const hasScraps = open.includes(0) && scraps - opened <= subject * LARGEST_SCRAPS;
    if (!hasScraps && !hasDropped) return;
    const alpha = outside.map((value) => 1 - value);
    softenOutline(alpha, depthInside(alpha, width, height), difference, width, height);
    const fromScrap = depthInside(open, width, height);
    const fromDropped = depthInside(
        droppedDepth.map((depth) => (depth > reach ? 0 : 1)),
        width,
        height,
    );
    for (let i = 0; i < total; i++) {
        const now = data[i * 4 + 3] / 255;
        const isScrap = hasScraps && fromScrap[i] <= reach && alpha[i] < now;
        const isLost = hasDropped && fromDropped[i] <= reach + SOFT_EDGE && alpha[i] > now;
        if (isScrap || isLost) setOpacity(picture, i, alpha[i], even);
    }
}
