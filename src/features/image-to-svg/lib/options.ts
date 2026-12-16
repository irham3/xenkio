import type { Options } from '@visioncortex/vtracer';

export interface Settings {
    mode: 'colour' | 'bw';
    /** 1 (rough) to 10 (every speck). */
    detail: number;
    /** 0 (straight edges) to 10 (soft curves). */
    smoothing: number;
    colours: number;
    /** Black and white: pixels darker than this become black. */
    threshold: number;
}

export const DEFAULT_SETTINGS: Settings = { mode: 'colour', detail: 7, smoothing: 4, colours: 16, threshold: 128 };

export function traceOptions({ mode, detail, smoothing, colours, threshold }: Settings): Options {
    const shared: Options = {
        // Patches of up to this many pixels across are dropped
        filterSpeckle: 11 - detail,
        mode: smoothing ? 'spline' : 'polygon',
        cornerThreshold: 10 + smoothing * 6,
        simplify: smoothing ? smoothing * 0.2 : undefined,
        pathPrecision: 2,
        optimize: 2,
    };
    return mode === 'bw'
        ? { ...shared, clustering: 'bw', binaryThreshold: threshold }
        : { ...shared, maxColors: colours, layerDifference: (11 - detail) * 4 };
}

/** Black and white has no transparency: see-through pixels count as white paper. */
export function flatten(pixels: Uint8Array): void {
    for (let i = 0; i < pixels.length; i += 4) {
        const alpha = pixels[i + 3] / 255;
        for (let c = i; c < i + 3; c++) pixels[c] = Math.round(pixels[c] * alpha + 255 * (1 - alpha));
        pixels[i + 3] = 255;
    }
}

export const pathCount = (svg: string): number => svg.split('<path').length - 1;
