import type { ColorModelId } from './types';

export interface ColorModel {
    label: string;
    /** What it is good at, shown under the choice. */
    hint: string;
    url: string;
    bytes: number;
    /** The id of the download that holds the model. */
    downloadId: string;
}

// DDColor (piddnad/DDColor, Apache-2.0, code and weights), exported to ONNX by scripts/colorize-models/export.py from
// the published weights, then made 16-bit with normalisation kept at 32-bit: a fully 16-bit graph gives wrong colours
// on WebGPU. Pinned to the commit that holds these exact files.
const DDCOLOR_BASE = 'https://huggingface.co/irhamtri/ddcolor-onnx/resolve/82805083751b1b765da6b23d23d4f5006fe8ca83';

export const COLOR_MODELS: Record<ColorModelId, ColorModel> = {
    tiny: {
        label: 'Quick',
        hint: 'Natural, gentle colours. A quarter of the download',
        url: `${DDCOLOR_BASE}/ddcolor-tiny-512-mixed.onnx`,
        bytes: 122_952_682,
        downloadId: 'colorize-tiny',
    },
    large: {
        label: 'Rich',
        hint: 'More varied, vivid colours. Bigger and slower',
        url: `${DDCOLOR_BASE}/ddcolor-large-512-mixed.onnx`,
        bytes: 469_652_383,
        downloadId: 'colorize-large',
    },
};

export const COLOR_CHOICES: ColorModelId[] = ['tiny', 'large'];

/** The side of the square the model sees. Colour is guessed there and spread over the full-size picture. */
export const MODEL_SIDE = 512;

/** The finished picture may hold at most this many pixels, so the browser does not run out of memory. */
export const MAX_PIXELS = 40_000_000;

/** Colour strength the slider allows, 1 being what the model gave. */
export const MAX_STRENGTH = 1.5;
