import {
    drawShadow,
    drawnSize,
    labStats,
    matchColours,
    toWorld,
    type Feet,
    type Layers,
    type Look,
    type Placement,
    type Size,
} from './composite';

/** The cut-out is worked on at this size at most; colour matching is per pixel. */
const WORK_LONG_SIDE = 2048;
/** The background's colours are read from a small copy. */
const STATS_LONG_SIDE = 256;

type Canvas = HTMLCanvasElement & Size;

function canvasOf(source: CanvasImageSource & Size, longSide: number): Canvas {
    const ratio = Math.min(1, longSide / Math.max(source.width, source.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(source.width * ratio));
    canvas.height = Math.max(1, Math.round(source.height * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw pictures (no 2D canvas).');
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas;
}

function pixelsOf(canvas: Canvas) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('This browser cannot read pictures (no 2D canvas).');
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

export interface Prepared {
    /** The cut-out as it came. */
    base: Canvas;
    /** The cut-out with its colours fully moved toward the background's. */
    matched: Canvas;
    feet: Feet;
    /** The scene's shadow colour, as CSS. */
    shadowColour: string;
    lean: number;
}

/** Rows this close to the lowest solid row, as a share of the shape's height, count as the feet. */
const FEET_BAND = 0.04;
const MAX_LEAN = 0.8;

/** Where the solid shape meets the ground: its lowest rows and their left and right ends. */
function feetOf({ data, width, height }: ImageData): Feet {
    const solid = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 128;
    let top = height,
        bottom = -1;
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++)
            if (solid(x, y)) {
                top = Math.min(top, y);
                bottom = y;
                break;
            }
    if (bottom < 0) return { left: 0.25, right: 0.75, bottom: 1 };
    const band = Math.max(1, Math.round((bottom - top) * FEET_BAND));
    let left = width,
        right = -1;
    for (let y = Math.max(top, bottom - band); y <= bottom; y++)
        for (let x = 0; x < width; x++)
            if (solid(x, y)) {
                left = Math.min(left, x);
                right = Math.max(right, x);
            }
    return { left: left / width, right: (right + 1) / width, bottom: (bottom + 1) / height };
}

/** The scene's own shadow colour (its darker third, darkened) and which side its light comes from. */
function sceneLight({ data, width, height }: ImageData) {
    const lightness: number[] = [];
    let left = 0,
        right = 0;
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const l = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
            lightness.push(l);
            // The upper half holds the sky and lamps; a third on each side is enough to tell the side.
            if (y < height / 2 && x < width / 3) left += l;
            if (y < height / 2 && x >= (2 * width) / 3) right += l;
        }
    const cut = [...lightness].sort((a, b) => a - b)[Math.floor(lightness.length / 3)];
    const sum = [0, 0, 0];
    let count = 0;
    lightness.forEach((l, p) => {
        if (l > cut) return;
        for (let c = 0; c < 3; c++) sum[c] += data[p * 4 + c];
        count++;
    });
    const mean = sum.map((v) => v / Math.max(1, count));
    // Scaled so the brightest channel lands at about 40 %: the shadow keeps the scene's hue.
    const peak = Math.max(1, ...mean);
    const [r, g, b] = mean.map((v) => Math.round((v / peak) * 100));
    const lean = Math.max(-MAX_LEAN, Math.min(MAX_LEAN, (4 * (left - right)) / Math.max(1, left + right)));
    return { shadowColour: `rgb(${r}, ${g}, ${b})`, lean };
}

/** The slow part, done once for each subject and background pair. */
export function prepare(cutout: CanvasImageSource & Size, background: CanvasImageSource & Size): Prepared {
    const base = canvasOf(cutout, WORK_LONG_SIDE);
    const pixels = pixelsOf(base);
    const scene = pixelsOf(canvasOf(background, STATS_LONG_SIDE));
    const shifted = matchColours(pixels.data, labStats(pixels.data, true), labStats(scene.data, false), 1);
    const { canvas: matched, ctx } = blank(base);
    ctx.putImageData(new ImageData(shifted, base.width, base.height), 0, 0);
    return { base, matched, feet: feetOf(pixels), ...sceneLight(scene) };
}

function blank(size: Size): { canvas: Canvas; ctx: CanvasRenderingContext2D } {
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw pictures (no 2D canvas).');
    return { canvas, ctx };
}

/** Feather radius at full softness, as a share of the cut-out's long side. */
const MAX_FEATHER = 0.012;

function feathered(base: Canvas, feather: number): Canvas {
    const { canvas, ctx } = blank(base);
    ctx.drawImage(base, 0, 0);
    const radius = feather * MAX_FEATHER * Math.max(base.width, base.height);
    if (radius >= 0.5) {
        // A blurred copy of the shape, kept only where it overlaps, fades the edge inward.
        const { canvas: mask, ctx: maskCtx } = blank(base);
        maskCtx.filter = `blur(${radius}px)`;
        maskCtx.drawImage(base, 0, 0);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(mask, 0, 0);
    }
    return canvas;
}

/** The cheap part, redone when a look setting changes: the quick preview subject, the clean cut-out and the silhouette. */
export function buildLayers(prepared: Prepared, look: Pick<Look, 'match' | 'feather'>) {
    const { base, matched, feet, shadowColour, lean } = prepared;
    const cut = feathered(base, look.feather);
    const { canvas: subject, ctx } = blank(base);
    ctx.drawImage(cut, 0, 0);
    if (look.match > 0) {
        // `source-atop` changes colour only; the cut-out's alpha stays as it was.
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = look.match;
        ctx.drawImage(matched, 0, 0);
    }

    const { canvas: silhouette, ctx: shadowCtx } = blank(base);
    shadowCtx.drawImage(cut, 0, 0);
    shadowCtx.globalCompositeOperation = 'source-in';
    shadowCtx.fillStyle = shadowColour;
    shadowCtx.fillRect(0, 0, base.width, base.height);
    return { subject, cut, silhouette, feet, lean };
}

export interface Crop {
    /** Crop rectangle in background pixels. */
    x: number;
    y: number;
    width: number;
    height: number;
    /** Crop pixels per background pixel. */
    scale: number;
    background: ImageData;
    subject: ImageData;
    subjectHeight: number;
}

/** Room around the subject, as a share of its height, so the blend can read the scene beside it. */
const CROP_MARGIN = 0.3;

/**
 * The scene (with shadows) and the plain placed cut-out, both drawn into one crop around the
 * subject at most `maxPixels` large: the input for the full blend.
 */
export function cropFor(
    layers: Layers,
    cut: CanvasImageSource,
    placement: Placement,
    look: Look,
    maxPixels: number,
    maxScale: number,
): Crop | null {
    const { background } = layers;
    const size = drawnSize(layers.subject, background, placement.scale);
    const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
    ].map(([sx, sy]) => toWorld({ x: (sx * size.width) / 2, y: (sy * size.height) / 2 }, placement));
    const margin = CROP_MARGIN * size.height;
    const x0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c.x)) - margin));
    const y0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c.y)) - margin));
    const x1 = Math.min(background.width, Math.ceil(Math.max(...corners.map((c) => c.x)) + margin));
    const y1 = Math.min(background.height, Math.ceil(Math.max(...corners.map((c) => c.y)) + margin));
    if (x1 - x0 < 2 || y1 - y0 < 2) return null;
    const width = x1 - x0,
        height = y1 - y0;
    const scale = Math.min(maxScale, Math.sqrt(maxPixels / (width * height)));
    const cw = Math.max(1, Math.round(width * scale)),
        ch = Math.max(1, Math.round(height * scale));

    const draw = (paint: (ctx: CanvasRenderingContext2D) => void) => {
        const { canvas, ctx } = blank({ width: cw, height: ch });
        ctx.setTransform(cw / width, 0, 0, ch / height, (-x0 * cw) / width, (-y0 * ch) / height);
        paint(ctx);
        return pixelsOf(canvas);
    };
    const scene = draw((ctx) => {
        ctx.drawImage(background, 0, 0, background.width, background.height);
        drawShadow(ctx, layers, placement, look);
    });
    const subject = draw((ctx) => {
        ctx.translate(placement.x, placement.y);
        ctx.rotate((placement.rotation * Math.PI) / 180);
        ctx.scale(placement.flip ? -1 : 1, 1);
        ctx.drawImage(cut, -size.width / 2, -size.height / 2, size.width, size.height);
    });
    return { x: x0, y: y0, width, height, scale, background: scene, subject, subjectHeight: size.height * scale };
}
