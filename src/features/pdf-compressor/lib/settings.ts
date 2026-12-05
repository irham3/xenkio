import { COMPRESSION_LEVELS } from '../constants';
import type { CompressionSettings } from '../types';

export interface Profile {
    quality: number;
    /** Longest image side in pixels; Infinity keeps the original size. */
    maxImageSide: number;
    renderScale: number;
}

/** The numbers a run uses: the level's preset, with any hand-set value on top. */
export function resolveProfile(settings: CompressionSettings): Profile {
    const preset = COMPRESSION_LEVELS[settings.level];
    const side = settings.maxImageSide;
    return {
        quality: settings.quality ?? preset.quality,
        maxImageSide: side === null ? preset.maxImageSide : side === 0 ? Infinity : side,
        renderScale: preset.renderScale,
    };
}

export function isCustom(settings: CompressionSettings): boolean {
    return settings.quality !== null || settings.maxImageSide !== null;
}
