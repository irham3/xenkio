/** A crop in pixels of the (rotated) frame. */
export interface CropRect {
    left: number;
    top: number;
    width: number;
    height: number;
}

export interface Size {
    width: number;
    height: number;
}

export type AspectId = 'free' | '16:9' | '9:16' | '1:1' | '4:5';

export const ASPECTS: { id: AspectId; label: string; ratio: number | null }[] = [
    { id: 'free', label: 'Free', ratio: null },
    { id: '16:9', label: '16:9', ratio: 16 / 9 },
    { id: '9:16', label: '9:16', ratio: 9 / 16 },
    { id: '1:1', label: '1:1', ratio: 1 },
    { id: '4:5', label: '4:5', ratio: 4 / 5 },
];

export function aspectRatio(id: AspectId): number | null {
    return ASPECTS.find((aspect) => aspect.id === id)?.ratio ?? null;
}

/** Smallest crop side in pixels, so a handle can never collapse the box. */
export const MIN_CROP = 32;

const even = (value: number) => Math.max(2, Math.floor(value / 2) * 2);
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Snaps a crop to even numbers inside the frame. H.264 and VP9 store colour at half resolution, so encoders need
 * even widths, heights and offsets.
 */
export function snapEven(rect: CropRect, frame: Size): CropRect {
    const width = Math.min(even(rect.width), even(frame.width));
    const height = Math.min(even(rect.height), even(frame.height));
    const left = clamp(Math.floor(rect.left / 2) * 2, 0, even(frame.width) - width);
    const top = clamp(Math.floor(rect.top / 2) * 2, 0, even(frame.height) - height);
    return { left, top, width, height };
}

/** The largest crop of this ratio that fits the frame, centred. A null ratio gives the whole frame. */
export function centeredCrop(frame: Size, ratio: number | null): CropRect {
    if (ratio === null) return snapEven({ left: 0, top: 0, ...frame }, frame);
    let width = frame.width;
    let height = width / ratio;
    if (height > frame.height) {
        height = frame.height;
        width = height * ratio;
    }
    return snapEven({ left: (frame.width - width) / 2, top: (frame.height - height) / 2, width, height }, frame);
}

/** True when a crop leaves the frame as it is. */
export function isFullFrame(rect: CropRect, frame: Size): boolean {
    return rect.left === 0 && rect.top === 0 && rect.width >= even(frame.width) && rect.height >= even(frame.height);
}

/** Moves a crop without letting it leave the frame. */
export function moveCrop(rect: CropRect, dx: number, dy: number, frame: Size): CropRect {
    return {
        ...rect,
        left: clamp(rect.left + dx, 0, frame.width - rect.width),
        top: clamp(rect.top + dy, 0, frame.height - rect.height),
    };
}

export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/**
 * Drags one handle of a crop by (dx, dy) pixels. The opposite side or corner stays put, the box stays inside the
 * frame, and with a ratio the box keeps that shape.
 */
export function resizeCrop(
    rect: CropRect,
    handle: Handle,
    dx: number,
    dy: number,
    ratio: number | null,
    frame: Size,
): CropRect {
    const movesLeft = handle.includes('w');
    const movesRight = handle.includes('e');
    const movesTop = handle.includes('n');
    const movesBottom = handle.includes('s');
    const right = rect.left + rect.width;
    const bottom = rect.top + rect.height;

    // Room from the fixed side to the frame edge the box grows towards
    let maxWidth = movesLeft ? right : movesRight ? frame.width - rect.left : frame.width;
    let maxHeight = movesTop ? bottom : movesBottom ? frame.height - rect.top : frame.height;

    let width = rect.width + (movesRight ? dx : movesLeft ? -dx : 0);
    let height = rect.height + (movesBottom ? dy : movesTop ? -dy : 0);

    if (ratio !== null) {
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        // An edge handle grows the other side evenly about the centre, so the room there is twice the nearer gap
        if (!movesLeft && !movesRight) maxWidth = 2 * Math.min(centerX, frame.width - centerX);
        if (!movesTop && !movesBottom) maxHeight = 2 * Math.min(centerY, frame.height - centerY);

        const horizontal = movesLeft || movesRight;
        const vertical = movesTop || movesBottom;
        if (horizontal && !vertical) height = width / ratio;
        else if (vertical && !horizontal) width = height * ratio;
        else if (width / ratio > height) height = width / ratio;
        else width = height * ratio;

        const minWidth = Math.max(MIN_CROP, MIN_CROP * ratio);
        if (width < minWidth) [width, height] = [minWidth, minWidth / ratio];
        if (width > maxWidth) [width, height] = [maxWidth, maxWidth / ratio];
        if (height > maxHeight) [width, height] = [maxHeight * ratio, maxHeight];

        const left = movesLeft ? right - width : movesRight ? rect.left : centerX - width / 2;
        const top = movesTop ? bottom - height : movesBottom ? rect.top : centerY - height / 2;
        return { left, top, width, height };
    }

    width = clamp(width, MIN_CROP, maxWidth);
    height = clamp(height, MIN_CROP, maxHeight);
    return {
        left: movesLeft ? right - width : rect.left,
        top: movesTop ? bottom - height : rect.top,
        width,
        height,
    };
}

/** Frame size after a quarter turn or none. */
export function rotatedSize(size: Size, rotation: number): Size {
    return rotation % 180 === 0 ? size : { width: size.height, height: size.width };
}

/** Output size after cropping and scaling so the short side is at most `maxShortSide` (null keeps it). Even. */
export function outputSize(crop: Size, maxShortSide: number | null): Size {
    const short = Math.min(crop.width, crop.height);
    if (maxShortSide === null || short <= maxShortSide) return { width: even(crop.width), height: even(crop.height) };
    const scale = maxShortSide / short;
    return { width: even(Math.round(crop.width * scale)), height: even(Math.round(crop.height * scale)) };
}
