import type { FrameId, OutputFormat, RedactStyle, SecretKind, Settings, SizeId } from './types';

export const DEFAULT_SETTINGS: Settings = {
    background: { kind: 'preset', id: 'sea-glass' },
    size: 'auto',
    frame: 'macos',
    frameTheme: 'light',
    url: 'example.com',
    padding: 8,
    radius: 12,
    shadow: 45,
    format: 'image/png',
    quality: 0.9,
    double: false,
};

export const SIZES: { id: SizeId; label: string; width: number; height: number }[] = [
    { id: 'auto', label: 'Fit screenshot', width: 0, height: 0 },
    { id: 'square', label: 'Square 1:1', width: 1080, height: 1080 },
    { id: 'portrait', label: 'Portrait 4:5', width: 1080, height: 1350 },
    { id: 'wide', label: 'Wide 16:9', width: 1920, height: 1080 },
    { id: 'x', label: 'X post', width: 1600, height: 900 },
    { id: 'linkedin', label: 'LinkedIn post', width: 1200, height: 627 },
    { id: 'og', label: 'Link preview', width: 1200, height: 630 },
];

export const FRAMES: [FrameId, string][] = [
    ['none', 'None'],
    ['macos', 'macOS'],
    ['windows', 'Windows'],
    ['browser', 'Browser'],
    ['phone', 'Phone'],
    ['laptop', 'Laptop'],
];

export const FORMATS: [OutputFormat, string][] = [
    ['image/png', 'PNG'],
    ['image/webp', 'WebP'],
    ['image/jpeg', 'JPEG'],
];

export const REDACT_STYLES: [RedactStyle, string][] = [
    ['blur', 'Blur'],
    ['solid', 'Solid cover'],
];

export const KIND_NAMES: Record<SecretKind, string> = {
    email: 'Email address',
    phone: 'Phone number',
    ip: 'IP address',
    secret: 'Key or token',
    card: 'Card number',
    iban: 'Bank account (IBAN)',
    id: 'ID or tax number',
};

export const SOLIDS: { color: string; label: string }[] = [
    { color: '#f4efe6', label: 'Paper' },
    { color: '#ffffff', label: 'White' },
    { color: '#16181d', label: 'Ink' },
    { color: '#b7c4ad', label: 'Sage' },
    { color: '#c9785a', label: 'Clay' },
    { color: '#a9c6dd', label: 'Sky' },
];

export interface BackgroundPreset {
    id: string;
    label: string;
    base: string;
    /** Soft round washes; position and radius as fractions of the canvas. */
    washes: { x: number; y: number; r: number; color: string }[];
}

export const PRESETS: BackgroundPreset[] = [
    {
        id: 'sea-glass',
        label: 'Sea glass',
        base: '#4f8f8b',
        washes: [
            { x: 0, y: 0, r: 0.9, color: '#c9e4d6' },
            { x: 1, y: 1, r: 0.8, color: '#1f5560' },
        ],
    },
    {
        id: 'apricot',
        label: 'Apricot',
        base: '#e0916a',
        washes: [
            { x: 0.1, y: 0, r: 0.9, color: '#f6d7b0' },
            { x: 1, y: 0.9, r: 0.8, color: '#a8452f' },
        ],
    },
    {
        id: 'fog',
        label: 'Fog',
        base: '#b8c4cd',
        washes: [
            { x: 0, y: 0.2, r: 0.8, color: '#eef1f2' },
            { x: 1, y: 1, r: 0.9, color: '#6d8296' },
        ],
    },
    {
        id: 'moss',
        label: 'Moss',
        base: '#4c6646',
        washes: [
            { x: 1, y: 0, r: 0.8, color: '#b5bd7c' },
            { x: 0, y: 1, r: 0.9, color: '#1c2f27' },
        ],
    },
    {
        id: 'night',
        label: 'Night harbour',
        base: '#1c2532',
        washes: [
            { x: 0.8, y: 0, r: 0.8, color: '#3d5f78' },
            { x: 0, y: 1, r: 0.7, color: '#0b0f15' },
        ],
    },
];
