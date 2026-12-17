import type { Detail, FrameId } from './types';

export const FRAMES: { id: FrameId; label: string; ratio?: number; hint: string }[] = [
    { id: '1:1', label: '1:1', ratio: 1, hint: 'Square post' },
    { id: '4:5', label: '4:5', ratio: 4 / 5, hint: 'Portrait post' },
    { id: '9:16', label: '9:16', ratio: 9 / 16, hint: 'Story, Reels, Shorts' },
    { id: '16:9', label: '16:9', ratio: 16 / 9, hint: 'Video, desktop wallpaper' },
    { id: '3:2', label: '3:2', ratio: 3 / 2, hint: 'Camera photo, landscape' },
    { id: '2:3', label: '2:3', ratio: 2 / 3, hint: 'Camera photo, portrait' },
    { id: '4:3', label: '4:3', ratio: 4 / 3, hint: 'Phone photo, landscape' },
    { id: '3:4', label: '3:4', ratio: 3 / 4, hint: 'Phone photo, portrait' },
    { id: '21:9', label: '21:9', ratio: 21 / 9, hint: 'Banner, ultrawide' },
    { id: 'custom', label: 'Custom', hint: 'Set each side yourself' },
];

/**
 * The model is MI-GAN (the object eraser's Quick model). LaMa, the eraser's Best model, was tried and left out:
 * on holes that reach the edge of the frame it paints grey bands, or streaks once the edge is mirrored.
 */
export const EXTEND_MODEL = 'quick' as const;

/** The long side of the canvas the model works on. Larger is sharper but slower: more squares to fill. */
export const DETAILS: Record<Detail, { label: string; hint: string; longSide: number }> = {
    standard: {
        label: 'Standard',
        hint: 'Works at about 1,000 pixels. A few seconds on a graphics card',
        longSide: 1024,
    },
    detailed: {
        label: 'Detailed',
        hint: 'Works at about 2,000 pixels: sharper new area, about four times as long',
        longSide: 2048,
    },
};
/**
 * How far, in working pixels, one fill may reach from what is already known. With the guide beyond it, 128
 * scored best on test photos: 256 left the guide unused and drifted, 64 smeared into streaks.
 */
export const REACH = 128;
/** Each step grows the area by at most this factor; MI-GAN smears when asked for much more at once. */
export const MAX_STEP_GROWTH = 1.6;
/** Each side may grow by at most this share of the picture's own width or height. */
export const MAX_SIDE_SHARE = 1;
/** Past this much new area (as a share of the picture), results get soft and invented: the page says so. */
export const LARGE_GROWTH = 1;
/** The finished picture may hold at most this many pixels, so the browser does not run out of memory. */
export const MAX_OUTPUT_PIXELS = 64_000_000;
