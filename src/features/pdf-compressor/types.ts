export type CompressionLevel = 'low' | 'medium' | 'high';

export interface CompressionSettings {
    level: CompressionLevel;
    removeMetadata: boolean;
    flattenPages: boolean;
    /** JPEG quality 0-1 chosen by hand; null follows the level. */
    quality: number | null;
    /** Longest image side in pixels chosen by hand; 0 keeps the original size; null follows the level. */
    maxImageSide: number | null;
    /** "Get under" size in bytes; null is off. */
    targetBytes: number | null;
}

export interface CompressionResult {
    originalSize: number;
    compressedSize: number;
    url: string | null; // null when nothing smaller than the original could be produced
    /** True when a target size was set and could not be reached. */
    targetMissed?: boolean;
}
