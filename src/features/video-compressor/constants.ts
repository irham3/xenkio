import { CompressionSettings } from './types';

export const DEFAULT_SETTINGS: CompressionSettings = {
    ratio: 0.5,
    targetBytes: null,
    resolution: 'original',
    audioMode: 'compress',
    audioBitrate: 96,
};

/** Size goals only; they never change the resolution. */
export const SIZE_PRESETS = [
    { label: 'Light', description: 'Barely any quality loss', ratio: 0.7 },
    { label: 'Balanced', description: 'Good quality, half the size', ratio: 0.5 },
    { label: 'Small', description: 'Visibly softer', ratio: 0.3 },
    { label: 'Tiny', description: 'For sharing in chats', ratio: 0.15 },
];

interface ResolutionOption {
    value: string;
    label: string;
    /** Short name shown next to the label, e.g. 1080p */
    detail?: string;
}

export const RESOLUTION_OPTIONS: readonly ResolutionOption[] = [
    { value: 'original', label: 'Same as original' },
    { value: '1080', label: 'Full HD', detail: '1080p' },
    { value: '720', label: 'HD', detail: '720p' },
    { value: '480', label: 'SD', detail: '480p' },
    { value: '360', label: 'Low', detail: '360p' },
    { value: '240', label: 'Very low', detail: '240p' },
];

/** Results expected to be bigger than this are written straight to disk where the browser allows it. */
export const DISK_RESULT_BYTES = 256 * 1024 * 1024;
