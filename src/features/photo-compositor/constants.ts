import type { Look } from './lib/composite';

export const DEFAULT_LOOK: Look = { match: 0.6, feather: 0.25, shadow: 0.5 };

/** Drawn subject height as a share of the background height. */
export const SCALE_RANGE = [0.05, 2] as const;

export type OutputFormat = 'image/png' | 'image/jpeg';

export const FORMAT_OPTIONS: [OutputFormat, string][] = [
    ['image/png', 'PNG'],
    ['image/jpeg', 'JPEG'],
];

export const JPEG_QUALITY = 0.92;
