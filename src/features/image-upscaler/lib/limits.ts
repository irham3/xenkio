import { MAX_OUTPUT_PIXELS, MAX_OUTPUT_SIDE, MODEL_SCALE } from '../constants';
import { outputSize } from './tiles';

const megapixels = (pixels: number) => `${Math.round(pixels / 1e6)} MP`;

/** The widest output that stays inside the pixel and side limits, at most ×4. */
export function maxOutputWidth(width: number, height: number): number {
    const byArea = Math.sqrt((MAX_OUTPUT_PIXELS * width) / height);
    const bySide = Math.min(MAX_OUTPUT_SIDE, (MAX_OUTPUT_SIDE * width) / height);
    return Math.max(width, Math.floor(Math.min(byArea, bySide, width * MODEL_SCALE)));
}

/** Why this output is too big for a browser tab, with what to choose instead; null when it fits. */
export function outputSizeProblem(width: number, height: number, scale: number): string | null {
    const out = outputSize(width, height, scale);
    if (out.width * out.height <= MAX_OUTPUT_PIXELS && Math.max(out.width, out.height) <= MAX_OUTPUT_SIDE) return null;
    return `The result would be ${out.width} × ${out.height} px (${megapixels(out.width * out.height)}), over the ${megapixels(MAX_OUTPUT_PIXELS)} a browser tab can build. Choose Fit to width with ${maxOutputWidth(width, height)} px or less.`;
}
