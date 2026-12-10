import { SIZES } from '../constants';
import type { FrameId, Rect, SizeId } from '../types';

export interface Insets {
    top: number;
    right: number;
    bottom: number;
    left: number;
}

/** Space a frame needs around a screenshot of this size, in screenshot pixels. */
export function frameInsets(frame: FrameId, width: number, height: number): Insets {
    // Small pictures keep a bar that is still readable.
    const unit = Math.max(width, 600) / 1000;
    const even = (size: number): Insets => ({ top: size, right: size, bottom: size, left: size });
    switch (frame) {
        case 'none':
            return even(0);
        case 'macos':
        case 'windows':
            return { ...even(0), top: Math.round(44 * unit) };
        case 'browser':
            return { ...even(0), top: Math.round(60 * unit) };
        case 'phone': {
            // A wide screenshot gets a phone held sideways: the thick ends move to the sides.
            const bezel = Math.round(0.045 * Math.min(width, height));
            const [ends, sides] = [bezel * 2, bezel];
            return width > height
                ? { top: sides, right: ends, bottom: sides, left: ends }
                : { top: ends, right: sides, bottom: ends, left: sides };
        }
        case 'laptop': {
            // The base sticks out past the lid on both sides.
            const side = Math.round(0.025 * width) + Math.round(0.07 * width);
            return {
                top: Math.round(0.035 * width),
                right: side,
                bottom: Math.round(0.025 * width) + Math.round(0.035 * width),
                left: side,
            };
        }
    }
}

export interface Layout {
    /** Size of the finished picture at 1×. */
    width: number;
    height: number;
    /** The frame and screenshot together. */
    box: Rect;
    /** Where the screenshot goes. */
    image: Rect;
    /** Canvas pixels per screenshot pixel. */
    scale: number;
}

export function layoutScene(
    imageWidth: number,
    imageHeight: number,
    frame: FrameId,
    size: SizeId,
    padding: number,
): Layout {
    const insets = frameInsets(frame, imageWidth, imageHeight);
    const framedWidth = imageWidth + insets.left + insets.right;
    const framedHeight = imageHeight + insets.top + insets.bottom;
    const preset = SIZES.find((entry) => entry.id === size);

    let width: number;
    let height: number;
    let scale: number;
    if (preset && preset.width > 0) {
        ({ width, height } = preset);
        const pad = (padding / 100) * Math.min(width, height);
        scale = Math.min((width - 2 * pad) / framedWidth, (height - 2 * pad) / framedHeight);
    } else {
        const pad = Math.round((padding / 100) * Math.min(framedWidth, framedHeight));
        width = framedWidth + 2 * pad;
        height = framedHeight + 2 * pad;
        scale = 1;
    }
    const box: Rect = {
        x: (width - framedWidth * scale) / 2,
        y: (height - framedHeight * scale) / 2,
        width: framedWidth * scale,
        height: framedHeight * scale,
    };
    const image: Rect = {
        x: box.x + insets.left * scale,
        y: box.y + insets.top * scale,
        width: imageWidth * scale,
        height: imageHeight * scale,
    };
    return { width, height, box, image, scale };
}

/** Browsers refuse bigger canvases, Safari first. */
export const MAX_PIXELS = 16_777_216;
export const MAX_SIDE = 8192;

/** How much to multiply the layout by for the file: the wish, cut down to what a canvas can hold. */
export function outputScale(width: number, height: number, wish: number): number {
    return Math.min(wish, MAX_SIDE / Math.max(width, height), Math.sqrt(MAX_PIXELS / (width * height)));
}

/** A rectangle between two drag points, kept inside the screenshot. */
export function boxFromPoints(
    a: { x: number; y: number },
    b: { x: number; y: number },
    width: number,
    height: number,
): Rect {
    const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));
    const x = clamp(Math.min(a.x, b.x), width);
    const y = clamp(Math.min(a.y, b.y), height);
    return { x, y, width: clamp(Math.max(a.x, b.x), width) - x, height: clamp(Math.max(a.y, b.y), height) - y };
}
