import type { BlinkMode, RunningTextConfig, ScrollDirection } from '../types';

/** One flash is two color changes: 175 ms per change stays under three flashes a second. */
export const MIN_FLASH_INTERVAL_MS = 175;
export const BLINK_SECONDS: Record<Exclude<BlinkMode, 'off'>, number> = { slow: 1.2, medium: 0.6, fast: 0.4 };

const PX_PER_SECOND_PER_STEP = 50;

export function clampFlashInterval(ms: number): number {
    return Math.max(MIN_FLASH_INTERVAL_MS, ms);
}

export function isBackgroundFlashing(
    config: Pick<RunningTextConfig, 'backgroundMode' | 'strobeMode' | 'splitSwap'>,
): boolean {
    return config.backgroundMode === 'split' ? config.splitSwap : config.strobeMode !== 'off';
}

export function hasFlashing(
    config: Pick<RunningTextConfig, 'backgroundMode' | 'strobeMode' | 'splitSwap' | 'blinkMode'>,
): boolean {
    return isBackgroundFlashing(config) || config.blinkMode !== 'off';
}

export function travelPx(speed: number, elapsedMs: number): number {
    return (Math.max(0, elapsedMs) / 1000) * speed * PX_PER_SECOND_PER_STEP;
}

/** Horizontal offset of the text: it enters from one edge, leaves at the other, repeats. */
export function marqueeX(
    travel: number,
    containerWidth: number,
    textWidth: number,
    direction: ScrollDirection,
): number {
    const cycle = containerWidth + textWidth;
    const position = cycle > 0 ? travel % cycle : 0;
    return direction === 'left' ? containerWidth - position : position - textWidth;
}
