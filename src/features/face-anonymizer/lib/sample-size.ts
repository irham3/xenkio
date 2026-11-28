import type { AnonymizationMode } from '../types';
import { BLUR_SAMPLES, MAX_BLUR_INTENSITY, MAX_PIXELATE_INTENSITY, MIN_INTENSITY, PIXEL_BLOCKS } from '../constants';

/** Size a face is reduced to. Relative to the face, so large faces hide as well as small ones. */
export function sampleSize(width: number, height: number, mode: AnonymizationMode, intensity: number) {
    const max = mode === 'blur' ? MAX_BLUR_INTENSITY : MAX_PIXELATE_INTENSITY;
    const { lightest, strongest } = mode === 'blur' ? BLUR_SAMPLES : PIXEL_BLOCKS;
    const strength = Math.min(1, Math.max(0, (intensity - MIN_INTENSITY) / (max - MIN_INTENSITY)));
    const across = lightest + (strongest - lightest) * strength;
    const scale = across / Math.max(width, height);
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
