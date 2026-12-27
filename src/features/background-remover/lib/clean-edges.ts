/**
 * Takes the old background's colour out of a cut-out. The models only return transparency, so an edge pixel keeps
 * the backdrop it was mixed with, a small gap may stay filled, and a glossy subject keeps the backdrop's light.
 *
 * Everything that varies slowly (the backdrop's colour, the depth inside the subject) is worked out on a copy no
 * larger than the models' own mask, which keeps a 16 megapixel photo affordable.
 */

/** RGBA, not premultiplied. */
export interface Pixels {
    data: Uint8ClampedArray | Uint8Array;
    width: number;
    height: number;
}

/** The models see 1024 px, so their mask is no finer than this. */
const GUIDE_SIDE = 1024;
/** Depth, in guide pixels, over which an edge is taken to be a mix of subject and backdrop. */
const MIXED_DEPTH = 3;
/** How far the backdrop's light reaches into the subject, as a part of the subject's longest side. */
const GLOW_REACH = 0.04;
/** A pixel is the backdrop when it differs from it by less than this part of the backdrop's own colour strength. */
const SAME_COLOUR = 0.13;
/** A gap is a small thing. A bigger patch in the backdrop's colour is taken to belong to the subject. */
const LARGEST_GAP = 0.015;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const ramp = (from: number, to: number, value: number) => {
    const t = clamp01((value - from) / (to - from));
    return t * t * (3 - 2 * t);
};

/** Mean over a square of side 2r + 1, with running sums, so the cost does not depend on the radius. */
export function boxBlur(source: Float32Array, width: number, height: number, radius: number): Float32Array {
    const rows = new Float32Array(source.length);
    const result = new Float32Array(source.length);
    const span = 2 * radius + 1;
    for (let y = 0; y < height; y++) {
        const start = y * width;
        let sum = 0;
        for (let x = -radius; x < width; x++) {
            if (x + radius < width) sum += source[start + x + radius];
            if (x - radius - 1 >= 0) sum -= source[start + x - radius - 1];
            if (x >= 0) rows[start + x] = sum / span;
        }
    }
    for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let y = -radius; y < height; y++) {
            if (y + radius < height) sum += rows[(y + radius) * width + x];
            if (y - radius - 1 >= 0) sum -= rows[(y - radius - 1) * width + x];
            if (y >= 0) result[y * width + x] = sum / span;
        }
    }
    return result;
}

/** The local mean of `values`, counting each pixel by its weight. Empty places take the overall mean. */
function weightedMean(values: Float32Array[], weight: Float32Array, width: number, height: number, radius: number) {
    const total = weight.reduce((sum, w) => sum + w, 0);
    // Two passes come close to a smooth falloff.
    const blur = (plane: Float32Array) => boxBlur(boxBlur(plane, width, height, radius), width, height, radius);
    const share = blur(weight);
    return values.map((plane) => {
        const weighted = plane.map((value, i) => value * weight[i]);
        const overall = total > 0 ? weighted.reduce((sum, value) => sum + value, 0) / total : 0;
        return blur(weighted).map((value, i) => (value + overall * 1e-4) / (share[i] + 1e-4));
    });
}

/** Steps from each pixel to the nearest one that is mostly transparent. The frame is not an edge. */
export function depthInside(alpha: Float32Array, width: number, height: number): Float32Array {
    const depth = alpha.map((a) => (a < 0.5 ? 0 : 1e6));
    const relax = (i: number, x: number, y: number, dx: number, dy: number, cost: number) => {
        if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) return;
        depth[i] = Math.min(depth[i], depth[i + dy * width + dx] + cost);
    };
    const sweep = (i: number, sign: 1 | -1) => {
        const x = i % width;
        const y = (i - x) / width;
        relax(i, x, y, -sign, 0, 1);
        relax(i, x, y, 0, -sign, 1);
        relax(i, x, y, -sign, -sign, Math.SQRT2);
        relax(i, x, y, sign, -sign, Math.SQRT2);
    };
    for (let i = 0; i < depth.length; i++) sweep(i, 1);
    for (let i = depth.length - 1; i >= 0; i--) sweep(i, -1);
    return depth;
}

/** Red, green, blue and alpha as planes from 0 to 1, averaged down to the guide size. */
export function shrink({ data, width, height }: Pixels, guideWidth: number, guideHeight: number): Float32Array[] {
    const planes = Array.from({ length: 4 }, () => new Float32Array(guideWidth * guideHeight));
    const count = new Float32Array(guideWidth * guideHeight);
    for (let y = 0; y < height; y++) {
        const row = Math.floor((y * guideHeight) / height) * guideWidth;
        for (let x = 0; x < width; x++) {
            const to = row + Math.floor((x * guideWidth) / width);
            const from = (y * width + x) * 4;
            for (let c = 0; c < 4; c++) planes[c][to] += data[from + c];
            count[to]++;
        }
    }
    planes.forEach((plane) => plane.forEach((sum, i) => (plane[i] = sum / (count[i] * 255))));
    return planes;
}

/** A colour without its brightness: what is left is hue and strength. */
function chroma(r: number, g: number, b: number): [number, number, number] {
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    return [r - luma, g - luma, b - luma];
}

/** How much of the backdrop's colour a pixel holds: 0 for none, 1 for as much as the backdrop itself. */
function tint(colour: readonly number[], backdrop: readonly number[]): number {
    const [r, g, b] = chroma(colour[0], colour[1], colour[2]);
    const [br, bg, bb] = chroma(backdrop[0], backdrop[1], backdrop[2]);
    return clamp01((r * br + g * bg + b * bb) / Math.max(1e-4, br * br + bg * bg + bb * bb));
}

/** Marks the patches of `candidate` pixels that cover no more than `limit` pixels each. */
export function smallPatches(
    candidate: (i: number) => boolean,
    width: number,
    height: number,
    limit: number,
): Float32Array {
    const small = new Float32Array(width * height);
    const seen = new Uint8Array(width * height);
    for (let start = 0; start < seen.length; start++) {
        if (seen[start] || !candidate(start)) continue;
        const patch = [start];
        seen[start] = 1;
        for (let next = 0; next < patch.length; next++) {
            const i = patch[next];
            const x = i % width;
            for (const n of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
                if (n < 0 || n >= seen.length || seen[n] || !candidate(n)) continue;
                seen[n] = 1;
                patch.push(n);
            }
        }
        if (patch.length <= limit) patch.forEach((i) => (small[i] = 1));
    }
    return small;
}

/** Cleans the picture in place. */
export function cleanEdges(picture: Pixels): void {
    const { data, width, height } = picture;
    const scale = Math.min(1, GUIDE_SIDE / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const colourAndAlpha = shrink(picture, w, h);
    const colour = colourAndAlpha.slice(0, 3);
    const alpha = colourAndAlpha[3];

    let [left, right, top, bottom] = [w, -1, h, -1];
    alpha.forEach((a, i) => {
        if (a < 0.5) return;
        const x = i % w;
        const y = (i - x) / w;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
    });
    if (right < 0) return;
    const reach = Math.round(Math.min(32, Math.max(8, GLOW_REACH * Math.max(right - left, bottom - top))));

    // The backdrop around each place, and how far it can be trusted: only one plain, strong colour leaves a cast
    // that can be told apart from the subject's own colours.
    const outside = alpha.map((a) => (a < 0.02 ? 1 : 0));
    const backdrop = weightedMean(colour, outside, w, h, reach * 2);
    const strayed = colour[0].map((_, i) => {
        const here = chroma(colour[0][i], colour[1][i], colour[2][i]);
        const around = chroma(backdrop[0][i], backdrop[1][i], backdrop[2][i]);
        return Math.hypot(here[0] - around[0], here[1] - around[1], here[2] - around[2]);
    });
    const [spread] = weightedMean([strayed], outside, w, h, reach * 2);
    const trust = spread.map((distance, i) => {
        const strength = Math.hypot(...chroma(backdrop[0][i], backdrop[1][i], backdrop[2][i]));
        return ramp(0.2, 0.4, strength) * (1 - ramp(0.15, 0.4, distance / Math.max(1e-4, strength)));
    });

    // Reads a guide plane between its pixels.
    let [i00, i10, i01, i11, fx, fy] = [0, 0, 0, 0, 0, 0];
    const aim = (x: number, y: number) => {
        const gx = Math.min(w - 1, Math.max(0, ((x + 0.5) * w) / width - 0.5));
        const gy = Math.min(h - 1, Math.max(0, ((y + 0.5) * h) / height - 0.5));
        const [x0, y0] = [Math.floor(gx), Math.floor(gy)];
        const right1 = x0 + 1 < w ? 1 : 0;
        i00 = y0 * w + x0;
        i10 = i00 + right1;
        i01 = i00 + (y0 + 1 < h ? w : 0);
        i11 = i01 + right1;
        fx = gx - x0;
        fy = gy - y0;
    };
    const read = (plane: Float32Array) =>
        (plane[i00] * (1 - fx) + plane[i10] * fx) * (1 - fy) + (plane[i01] * (1 - fx) + plane[i11] * fx) * fy;
    const back = [0, 0, 0];
    const own = [0, 0, 0];
    const lit = [0, 0, 0];
    const body = [0, 0, 0];
    const readBackdrop = () => backdrop.forEach((plane, c) => (back[c] = read(plane)));
    const readPixel = (i: number) => own.forEach((_, c) => (own[c] = data[i + c] / 255));

    // First the gaps the model filled in, such as the loop of a strap: near the edge and the backdrop's own colour.
    const roughDepth = depthInside(alpha, w, h);
    const solid = alpha.reduce((sum, a) => sum + a, 0);
    const looksLikeBackdrop = (i: number) => {
        const strength = Math.hypot(...chroma(backdrop[0][i], backdrop[1][i], backdrop[2][i]));
        const distance = Math.hypot(...colour.map((plane, c) => plane[i] - backdrop[c][i]));
        return alpha[i] > 0.02 && distance < SAME_COLOUR * 2 * strength;
    };
    // Grown by a pixel so the soft rim of a gap goes with it.
    const gaps = boxBlur(smallPatches(looksLikeBackdrop, w, h, solid * LARGEST_GAP), w, h, 1).map((v) =>
        clamp01(v * 9),
    );
    for (let y = 0, i = 0; y < height; y++) {
        for (let x = 0; x < width; x++, i += 4) {
            if (data[i + 3] === 0) continue;
            aim(x, y);
            const near = 1 - ramp(reach * 1.5, reach * 2, read(roughDepth));
            const sure = near * read(trust) * read(gaps);
            if (sure < 0.01) continue;
            readPixel(i);
            readBackdrop();
            const distance = Math.hypot(own[0] - back[0], own[1] - back[1], own[2] - back[2]);
            const same = SAME_COLOUR * Math.hypot(...chroma(back[0], back[1], back[2]));
            data[i + 3] *= 1 - sure * (1 - ramp(same, same * 2, distance));
        }
    }

    // Then the cast. What the subject shows further in is its own colour, so an orange sleeve in front of an orange
    // wall keeps its orange, and only the extra near the edge is taken as the backdrop's light.
    const trimmed = shrink(picture, w, h)[3];
    // Smoothed, because whole steps would show as a sawtooth along slanted edges.
    const depth = boxBlur(
        depthInside(trimmed, w, h).map((d) => Math.min(d, reach * 2)),
        w,
        h,
        1,
    );
    const tints = colour[0].map((_, i) =>
        tint([colour[0][i], colour[1][i], colour[2][i]], [backdrop[0][i], backdrop[1][i], backdrop[2][i]]),
    );
    // Two samples of the subject's own colour: just behind the rim, and further in, past any glow.
    const solidOnly = (from: number, to: number) =>
        depth.map((d, i) => (trimmed[i] > 0.98 ? Math.max(0, Math.min(d, to) - from) ** 2 + 1e-6 : 0));
    const [nearTint, ...nearColour] = weightedMean([tints, ...colour], solidOnly(MIXED_DEPTH - 1, 6), w, h, 5);
    const [farTint, ...farColour] = weightedMean([tints, ...colour], solidOnly(reach * 0.3, reach), w, h, reach);
    // Judged over a small area, or single pixels would fall on either side of the line and leave specks.
    const lumas = colour[0].map((red, i) => 0.299 * red + 0.587 * colour[1][i] + 0.114 * colour[2][i]);
    const [brightness] = weightedMean(
        [lumas],
        trimmed.map((a) => a * a),
        w,
        h,
        MIXED_DEPTH,
    );
    const subject = weightedMean(
        colour,
        trimmed.map((a) => a * a),
        w,
        h,
        MIXED_DEPTH,
    );
    const behind = weightedMean(
        colour,
        trimmed.map((a) => (1 - a) ** 2),
        w,
        h,
        MIXED_DEPTH,
    );

    for (let y = 0, i = 0; y < height; y++) {
        for (let x = 0; x < width; x++, i += 4) {
            if (data[i + 3] === 0) continue;
            aim(x, y);
            const inside = read(depth);
            const a = data[i + 3] / 255;
            if (a > 0.99 && inside > reach) continue;
            readPixel(i);
            readBackdrop();

            // Light from the backdrop only shows as a glow on a dark surface. A bright one, such as skin in front of
            // an orange wall, may have that hue by itself, so there only the rim is compared with what is behind it.
            const dark = 1 - ramp(0.22, 0.38, read(brightness));
            const expected = read(nearTint) + (Math.min(read(nearTint), read(farTint)) - read(nearTint)) * dark;
            const extra = clamp01((tint(own, back) - expected) / Math.max(0.05, 1 - expected));
            const rim = 1 - ramp(MIXED_DEPTH * 0.5, MIXED_DEPTH * 1.5, inside);
            const cast = extra * read(trust) * Math.max(rim, dark * (1 - ramp(reach * 0.5, reach, inside)));
            const mixed = cast * rim;
            const kept = Math.min(a, 1 - mixed);
            // Never more than the pixel holds, or the channels that run out first leave the opposite hue behind.
            const light = Math.min(cast, ...own.map((value, c) => value / Math.max(0.01, back[c])));
            own.forEach(
                (value, c) => (lit[c] = (value - light * back[c]) / Math.max(0.05, 1 - Math.min(mixed, light))),
            );
            const luma = 0.299 * lit[0] + 0.587 * lit[1] + 0.114 * lit[2];
            own.forEach((_, c) => (body[c] = read(nearColour[c]) * (1 - dark) + read(farColour[c]) * dark));
            const bodyLuma = Math.max(0.02, 0.299 * body[0] + 0.587 * body[1] + 0.114 * body[2]);
            const fade = ramp(0, 0.3, cast);
            for (let c = 0; c < 3; c++) {
                // The subject's own hue at this pixel's brightness, and its plain colour where little of it is left.
                const toned = body[c] * Math.min(2, luma / bodyLuma) * (1 - mixed) + body[c] * mixed;
                const clean = lit[c] + (toned - lit[c]) * fade;
                // Without a plain backdrop, the colours on both sides tell what the mixed pixel was made of.
                const front = read(subject[c]);
                const unmixed = front + a * (own[c] - a * front - (1 - a) * read(behind[c]));
                data[i + c] = Math.round(
                    255 * clamp01(clean + (unmixed - clean) * (1 - read(trust)) * (a < 0.99 ? 1 : 0)),
                );
            }
            data[i + 3] = Math.round(255 * kept);
        }
    }
}
