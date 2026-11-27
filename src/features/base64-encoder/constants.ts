import type { Base64Mode, Base64Options } from './types';

export const BASE64_MODES: { id: Base64Mode; name: string; description: string }[] = [
  { id: 'encode', name: 'Encode', description: 'Convert text or a file to a Base64 string' },
  { id: 'decode', name: 'Decode', description: 'Convert a Base64 string back to text or a file' },
];

export const DEFAULT_OPTIONS: Base64Options = {
  mode: 'encode',
  input: '',
  urlSafe: false,
};

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
