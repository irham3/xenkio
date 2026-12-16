import { labStats, matchColours, type Look, type Size } from './composite';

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
}

/** The slow part, done once for each subject and background pair. */
export function prepare(cutout: CanvasImageSource & Size, background: CanvasImageSource & Size): Prepared {
    const base = canvasOf(cutout, WORK_LONG_SIDE);
    const pixels = pixelsOf(base);
    const target = labStats(pixelsOf(canvasOf(background, STATS_LONG_SIDE)).data, false);
    const shifted = matchColours(pixels.data, labStats(pixels.data, true), target, 1);
    const { canvas: matched, ctx } = blank(base);
    ctx.putImageData(new ImageData(shifted, base.width, base.height), 0, 0);
    return { base, matched };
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

/** The cheap part, redone when a look setting changes: colour blend, soft edge and silhouette. */
export function buildLayers({ base, matched }: Prepared, look: Pick<Look, 'match' | 'feather'>) {
    const { canvas: subject, ctx } = blank(base);
    ctx.drawImage(base, 0, 0);
    if (look.match > 0) {
        // `source-atop` changes colour only; the cut-out's alpha stays as it was.
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = look.match;
        ctx.drawImage(matched, 0, 0);
    }

    const radius = look.feather * MAX_FEATHER * Math.max(base.width, base.height);
    if (radius >= 0.5) {
        // A blurred copy of the shape, kept only where it overlaps, fades the edge inward.
        const { canvas: mask, ctx: maskCtx } = blank(base);
        maskCtx.filter = `blur(${radius}px)`;
        maskCtx.drawImage(base, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(mask, 0, 0);
    }

    const { canvas: silhouette, ctx: shadowCtx } = blank(base);
    shadowCtx.drawImage(subject, 0, 0);
    shadowCtx.globalCompositeOperation = 'source-in';
    shadowCtx.fillStyle = '#000';
    shadowCtx.fillRect(0, 0, base.width, base.height);
    return { subject, silhouette };
}
