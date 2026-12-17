import { axisSpan, blendTile, outputSize, planAxis, readTile, scaleAlpha } from './tiles';

/** Runs the network on one planar RGB tile (0..1) and returns its ×`modelScale` output, planar RGB. */
export type RunTile = (input: Float32Array, width: number, height: number) => Promise<Float32Array>;

export interface TileOptions {
    /** Window side in input pixels. */
    window: number;
    /** Pixels thrown away at each window edge. */
    margin: number;
    /** Minimum overlap, past the margins, that two tiles fade across. */
    blend: number;
    /** The model only takes windows of exactly `window` pixels. */
    fixed: boolean;
    modelScale: number;
}

export interface UpscaleInput {
    pixels: Uint8ClampedArray;
    width: number;
    height: number;
    /** Output size over input size, from 1 to `modelScale`. */
    scale: number;
}

export interface UpscaleHooks {
    /** Called after each tile with tiles done and the total. */
    onTile?: (done: number, total: number) => void;
    /** Throws to stop between tiles. */
    checkCancel?: () => void;
}

/** Number of tiles a picture needs, for progress and time estimates. */
export function tileCount(width: number, height: number, options: TileOptions): number {
    const { window, margin, blend, fixed } = options;
    return (
        planAxis(width, window, margin, blend, fixed).tiles.length *
        planAxis(height, window, margin, blend, fixed).tiles.length
    );
}

/** Upscales an RGBA picture tile by tile and returns the RGBA output. */
export async function upscalePixels(
    { pixels, width, height, scale }: UpscaleInput,
    options: TileOptions,
    runTile: RunTile,
    { onTile, checkCancel }: UpscaleHooks = {},
): Promise<{ data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number }> {
    const { window, margin, blend, fixed, modelScale } = options;
    const size = outputSize(width, height, scale);
    // The output may be on a fractional scale (fit to width), so each axis keeps its own exact ratio.
    const scaleX = size.width / width;
    const scaleY = size.height / height;
    const out = new Uint8ClampedArray(size.width * size.height * 4);
    const xs = planAxis(width, window, margin, blend, fixed);
    const ys = planAxis(height, window, margin, blend, fixed);
    const xSpans = xs.tiles.map((_, i) => axisSpan(xs, i, width, scaleX, size.width));
    const total = xs.tiles.length * ys.tiles.length;
    let done = 0;

    for (let row = 0; row < ys.tiles.length; row++) {
        const ySpan = axisSpan(ys, row, height, scaleY, size.height);
        for (let col = 0; col < xs.tiles.length; col++) {
            checkCancel?.();
            const tile = { x: xs.tiles[col], y: ys.tiles[row] };
            const input = readTile(pixels, width, height, tile);
            const model = await runTile(input, tile.x.size, tile.y.size);
            checkCancel?.();
            blendTile(out, size.width, model, tile, { x: xSpans[col], y: ySpan }, { x: scaleX, y: scaleY }, modelScale);
            onTile?.(++done, total);
        }
    }

    if (hasTransparency(pixels)) scaleAlpha(out, size.width, size.height, pixels, width, height);
    return { data: out, ...size };
}

function hasTransparency(pixels: Uint8ClampedArray): boolean {
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 255) return true;
    return false;
}
