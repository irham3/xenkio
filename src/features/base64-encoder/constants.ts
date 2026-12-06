import type { Base64Mode, Base64Options } from './types';

export const BASE64_MODES: { id: Base64Mode; name: string }[] = [
    { id: 'encode', name: 'Encode' },
    { id: 'decode', name: 'Decode' },
];

export const DEFAULT_OPTIONS: Base64Options = {
    mode: 'encode',
    input: '',
    urlSafe: false,
};

// Bytes read per step when encoding a file. A multiple of 3, so no chunk but the last needs padding.
export const FILE_CHUNK_BYTES = 3 * 4 * 1024 * 1024;
// A text area cannot show a result of any size, so a file's result is previewed up to this many characters.
export const PREVIEW_CHARS = 100_000;
