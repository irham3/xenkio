import { CompressionLevel, CompressionSettings } from './types';

export const DEFAULT_SETTINGS: CompressionSettings = {
    level: 'medium',
    removeMetadata: true,
    flattenPages: false,
    quality: null,
    maxImageSide: null,
    targetBytes: null,
};

/** Longest-side choices in the Advanced panel; 0 keeps the original size. */
export const IMAGE_SIDE_CHOICES = [1000, 1400, 2000, 3000, 0] as const;

interface LevelProfile {
    quality: number; // JPEG quality, 0-1
    maxImageSide: number; // Longest side kept for embedded images, in pixels
    renderScale: number; // Pixels per PDF point when flattening pages
    description: string;
}

export const COMPRESSION_LEVELS: Record<CompressionLevel, LevelProfile> = {
    low: { quality: 0.82, maxImageSide: 3000, renderScale: 2, description: 'Best quality, smaller file reduction' },
    medium: { quality: 0.65, maxImageSide: 2000, renderScale: 1.5, description: 'Balanced for everyday use' },
    high: {
        quality: 0.45,
        maxImageSide: 1400,
        renderScale: 1,
        description: 'Maximum compression, visibly softer images',
    },
};
