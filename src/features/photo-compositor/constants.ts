import type { Look } from './lib/composite';

export const DEFAULT_LOOK: Look = {
    match: 0.7,
    feather: 0.2,
    shadow: null,
    shadowAngle: null,
    shadowLength: null,
    shadowSoftness: null,
    edges: 0.4,
    wrap: 0.3,
    grain: 1,
};

/** Settings that change the blended subject itself, so a new blend is needed when they change. */
export const BLEND_KEYS = ['match', 'feather', 'edges', 'wrap', 'grain'] as const;

/** Quiet time after the last change before the full blend runs. */
export const BLEND_DELAY_MS = 160;
/** Largest crop, in pixels, the blend works on for the preview and for the download. */
export const PREVIEW_BLEND_PIXELS = 1_500_000;
export const SAVE_BLEND_PIXELS = 4_000_000;

/** Drawn subject height as a share of the background height. */
export const SCALE_RANGE = [0.05, 2] as const;

export type OutputFormat = 'image/png' | 'image/jpeg';

export const FORMAT_OPTIONS: [OutputFormat, string][] = [
    ['image/png', 'PNG'],
    ['image/jpeg', 'JPEG'],
];

export const JPEG_QUALITY = 0.92;

/** PCT-Net (MPL-2.0, Rakuten), see scripts/harmonize-models/export.py. */
export const HARMONIZE_MODEL = {
    downloadId: 'harmonize-pctnet',
    label: 'AI blend',
    hint: 'PCT-Net. Learns how the scene is lit and recolours the subject to match',
    url: '/models/photo-compositor/pctnet-cnn-256.onnx',
    bytes: 8_769_872,
} as const;

/** The model sees the picture at this size and returns a colour change for each of its pixels. */
export const HARMONIZE_SIDE = 256;

export type ColourMode = 'ai' | 'quick';

export const COLOUR_MODE_OPTIONS: [ColourMode, string][] = [
    ['ai', 'AI (PCT-Net)'],
    ['quick', 'Quick'],
];
