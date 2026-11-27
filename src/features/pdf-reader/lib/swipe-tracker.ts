import type { GestureDirection } from '../types';

const COOLDOWN_MS = 600;
const SWIPE_WINDOW_MS = 800;
/** Share of the frame width the wrist has to travel. */
const SWIPE_DISTANCE = 0.15;

/**
 * Feed it the wrist position (0..1, mirrored like a selfie view). Moving the hand
 * to the right means "next page", to the left means "previous page".
 */
export function createSwipeTracker(): (wristX: number, now: number) => GestureDirection {
    let start: { x: number; time: number } | null = null;
    let lastTrigger = -Infinity;

    return (wristX, now) => {
        if (now - lastTrigger < COOLDOWN_MS) {
            start = null;
            return 'none';
        }
        if (!start || now - start.time > SWIPE_WINDOW_MS) {
            start = { x: wristX, time: now };
            return 'none';
        }
        const travelled = wristX - start.x;
        if (Math.abs(travelled) <= SWIPE_DISTANCE) return 'none';

        start = null;
        lastTrigger = now;
        return travelled > 0 ? 'next' : 'prev';
    };
}
