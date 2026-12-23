import type { EventProps } from './analytics';
import { connectionIsMetered } from './offline-mode';

const MB = 1024 * 1024;

/** A size range instead of the exact bytes, which could single out one file. */
export function sizeRange(bytes: number): string {
    if (bytes < MB) return 'under 1 MB';
    if (bytes < 10 * MB) return '1-10 MB';
    if (bytes < 100 * MB) return '10-100 MB';
    if (bytes < 1024 * MB) return '100 MB-1 GB';
    return 'over 1 GB';
}

/** The media type the browser derived from the extension. Anything malformed is not passed on. */
function mediaType(file: { type: string }): string {
    const type = file.type.split(';')[0].toLowerCase();
    return /^[a-z]+\/[a-z0-9.+-]{1,80}$/.test(type) ? type : 'unknown';
}

/** What may be said about chosen files: how many, their media type and a size range. Never a name. */
export function describeFiles(files: ReadonlyArray<{ type: string; size: number }>): EventProps {
    const types = new Set(files.map(mediaType));
    return {
        files: files.length,
        file_type: types.size === 1 ? [...types][0] : 'mixed',
        total_size: sizeRange(files.reduce((total, file) => total + file.size, 0)),
    };
}

/** Whole seconds since a `performance.now()` reading. */
export function secondsSince(start: number): number {
    return Math.round((performance.now() - start) / 1000);
}

/** Three steps only: exact cores and memory would help to fingerprint a visitor. */
export function deviceTier(cores: number, memoryGb = 8): 'low' | 'mid' | 'high' {
    if (cores <= 2 || memoryGb <= 2) return 'low';
    return cores >= 8 && memoryGb >= 8 ? 'high' : 'mid';
}

/** Facts about this build and browser that explain why a tool is slow or fails, sent with every event. */
export function environmentProps(): EventProps {
    const { deviceMemory } = navigator as Navigator & { deviceMemory?: number };
    return {
        app_version: process.env.NEXT_PUBLIC_APP_VERSION ?? 'unknown',
        display_mode: matchMedia('(display-mode: standalone)').matches ? 'installed' : 'browser',
        touch: matchMedia('(pointer: coarse)').matches,
        prefers_dark: matchMedia('(prefers-color-scheme: dark)').matches,
        reduced_motion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        device_tier: deviceTier(navigator.hardwareConcurrency, deviceMemory),
        webgpu: 'gpu' in navigator,
        cross_origin_isolated: window.crossOriginIsolated,
        metered: connectionIsMetered(),
    };
}
