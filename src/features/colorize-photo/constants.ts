import type { Taming } from './lib/lab';
import type { ColorModelId } from './types';

export interface ColorModel {
    label: string;
    /** What it is good at, shown under the choice. */
    hint: string;
    url: string;
    bytes: number;
    /** The id of the download that holds the model. */
    downloadId: string;
    /** How much of its colour to keep, see Taming. */
    taming: Taming;
}

// DDColor (piddnad/DDColor, Apache-2.0, code and weights), exported to ONNX by scripts/colorize-models/export.py from
// the published weights, then made 16-bit with normalisation kept at 32-bit: a fully 16-bit graph gives wrong colours
// on WebGPU. Pinned to the commit that first held each file, so a saved model stays valid.
const HF = 'https://huggingface.co/irhamtri/ddcolor-onnx/resolve';
const FIRST = `${HF}/82805083751b1b765da6b23d23d4f5006fe8ca83`;
const SECOND = `${HF}/d470ba36be379adab77e873cffdf5251a08e64d2`;

export const COLOR_MODELS: Record<ColorModelId, ColorModel> = {
    tiny: {
        label: 'Quick',
        hint: 'Gentle colours, the smallest download. Try it first',
        url: `${FIRST}/ddcolor-tiny-512-mixed.onnx`,
        bytes: 122_952_682,
        downloadId: 'colorize-tiny',
        taming: { scale: 0.6, most: 35, faint: 12 },
    },
    // DDColor-L as in the paper. The ModelScope DDColor-L was tried and left out: it painted pink and blue patches on
    // plain grey backgrounds.
    paper: {
        label: 'Natural',
        hint: 'Even, true-to-life colours. Bigger and slower',
        url: `${SECOND}/ddcolor-paper-512-mixed.onnx`,
        bytes: 469_662_620,
        downloadId: 'colorize-paper',
        taming: { scale: 0.9, most: 50, faint: 12 },
    },
    // DDColor-L trained on more data with many artistic images, and without the loss that pushes for colourfulness.
    artistic: {
        label: 'Artistic',
        hint: 'Clean, lively colours that stay off plain backgrounds. Best for comics and drawings',
        url: `${SECOND}/ddcolor-artistic-512-mixed.onnx`,
        bytes: 469_647_497,
        downloadId: 'colorize-artistic',
        taming: { scale: 1, most: 50, faint: 8 },
    },
};

export const COLOR_CHOICES: ColorModelId[] = ['tiny', 'paper', 'artistic'];

/** The side of the square the model sees. Colour is guessed there and spread over the full-size picture. */
export const MODEL_SIDE = 512;

/** The finished picture may hold at most this many pixels, so the browser does not run out of memory. */
export const MAX_PIXELS = 40_000_000;

/** Colour strength the slider allows, 1 being what the model gave. */
export const MAX_STRENGTH = 1.5;
