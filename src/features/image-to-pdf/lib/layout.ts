export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface Placement extends Box {
    angle: number;
}

/**
 * pdf-lib draw arguments that show an image with the given EXIF orientation upright
 * inside `box`, without re-encoding it. Negative sizes mirror the image.
 */
export function placeOrientedImage(orientation: number, { x, y, width, height }: Box): Placement {
    const right = x + width;
    const top = y + height;
    switch (orientation) {
        case 2:
            return { x: right, y, width: -width, height, angle: 0 };
        case 3:
            return { x: right, y: top, width, height, angle: 180 };
        case 4:
            return { x, y: top, width, height: -height, angle: 0 };
        case 5:
            return { x: right, y: top, width: height, height: -width, angle: -90 };
        case 6:
            return { x, y: top, width: height, height: width, angle: -90 };
        case 7:
            return { x, y, width: height, height: -width, angle: 90 };
        case 8:
            return { x: right, y, width: height, height: width, angle: 90 };
        default:
            return { x, y, width, height, angle: 0 };
    }
}
