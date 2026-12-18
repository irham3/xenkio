/**
 * Point numbers in MediaPipe's 478-point face mesh. "Right" and "left" are the person's own sides, so
 * the right eye is on the left of the picture.
 */
export const MESH = {
    rightEyeUpper: [33, 246, 161, 160, 159, 158, 157, 173, 133],
    rightEyeLower: [33, 7, 163, 144, 145, 153, 154, 155, 133],
    leftEyeUpper: [362, 398, 384, 385, 386, 387, 388, 466, 263],
    leftEyeLower: [362, 382, 381, 380, 374, 373, 390, 249, 263],
    rightIris: [468, 469, 470, 471, 472],
    leftIris: [473, 474, 475, 476, 477],
    rightBrow: [46, 53, 52, 65, 55, 70, 63, 105, 66, 107],
    leftBrow: [276, 283, 282, 295, 285, 300, 293, 334, 296, 336],
    /** Round the outside of the lips, starting at the right corner. */
    lipsOuter: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185],
    lipsInner: [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191],
    mouthCorners: [61, 291],
    rightCheek: [50, 205, 187],
    leftCheek: [280, 425, 411],
    /** Round the edge of the face, from the top of the forehead. */
    faceOval: [
        10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149,
        150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
    ],
    noseBridge: [168, 6, 197, 195, 5, 4, 1],
    /** The skin between the mouth and the nose and chin, which keeps a smile from dragging them along. */
    aroundMouth: [164, 2, 98, 327, 18, 200, 199, 175],
} as const;

export interface Point {
    x: number;
    y: number;
}

export const pointAt = (points: Float32Array, index: number): Point => ({
    x: points[index * 2],
    y: points[index * 2 + 1],
});

export const centreOf = (points: Float32Array, indices: readonly number[]): Point => {
    let x = 0;
    let y = 0;
    for (const index of indices) {
        x += points[index * 2];
        y += points[index * 2 + 1];
    }
    return { x: x / indices.length, y: y / indices.length };
};

export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** The distance between the eye centres: the unit every face edit is measured in. */
export const eyeSpan = (points: Float32Array): number =>
    distance(centreOf(points, MESH.rightIris), centreOf(points, MESH.leftIris));
