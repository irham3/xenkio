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

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
