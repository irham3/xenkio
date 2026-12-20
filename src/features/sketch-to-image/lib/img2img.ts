import { ddimTimesteps, diffusionFrame } from '@/features/extend-photo/lib/diffusion';
import { SKETCH } from '../constants';

/**
 * The training steps a drawing-to-picture run visits: the end of a `steps` run, as long as `strength` of it.
 * A strength of 1 starts from pure noise; lower keeps more of the drawing.
 */
export function img2imgTimesteps(steps: number, strength: number): number[] {
    const kept = Math.min(steps, Math.max(1, Math.round(steps * strength)));
    return ddimTimesteps(steps).slice(steps - kept);
}

/** The description in the style's sentence; an empty description lets the drawing speak for itself. */
export function stylePrompt(template: string, description: string): string {
    const subject = description.replace(/\s+/g, ' ').trim();
    return template.replace('{}', subject || 'the scene');
}

/** A pixel this close to white on every channel counts as empty paper. */
const PAPER = 235;
/** Past this share of empty paper the drawing counts as lines on white. */
const LINE_DRAWING = 0.6;

/** Which RGBA pixels are empty white paper, and whether there is so much of it that the drawing is just lines. */
export function emptyPaper(pixels: Uint8ClampedArray) {
    const paper = new Uint8Array(pixels.length / 4);
    let blank = 0;
    for (let i = 0; i < paper.length; i++) {
        if (pixels[i * 4] >= PAPER && pixels[i * 4 + 1] >= PAPER && pixels[i * 4 + 2] >= PAPER) {
            paper[i] = 1;
            blank++;
        }
    }
    return { paper, lines: blank / paper.length > LINE_DRAWING };
}

/** The size the detail pass redraws a picture of `width` × `height` at; both sides a multiple of 64. */
export const detailFrame = (width: number, height: number) => diffusionFrame(width, height, SKETCH.detailLongSide);
