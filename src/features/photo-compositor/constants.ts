import type { Look } from './lib/composite';

export const DEFAULT_LOOK: Look = { match: 0.7, feather: 0.2, shadow: 0.5, edges: 0.5, wrap: 0.35, grain: 1 };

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
