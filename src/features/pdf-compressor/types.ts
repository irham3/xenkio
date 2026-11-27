export type CompressionLevel = 'low' | 'medium' | 'high';

export interface CompressionSettings {
    level: CompressionLevel;
    removeMetadata: boolean;
    flattenPages: boolean;
}

export interface CompressionResult {
    originalSize: number;
    compressedSize: number;
    url: string | null; // null when nothing smaller than the original could be produced
}
