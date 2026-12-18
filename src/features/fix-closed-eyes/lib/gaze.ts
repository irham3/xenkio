import { centreOf, distance, MESH, pointAt } from '@/lib/face-landmarks/mesh';

/** At or below this, a face counts as looking at the camera. */
export const FACING_CAMERA = 0.12;

/** How far an iris sits from the middle of its eye, as a share of the eye's width. */
function irisOffset(points: Float32Array, upper: readonly number[], lower: readonly number[], iris: number): number {
    const width = distance(pointAt(points, upper[0]), pointAt(points, upper[upper.length - 1])) || 1;
    return distance(pointAt(points, iris), centreOf(points, [...upper, ...lower])) / width;
}

/**
 * How far a face looks away from the camera: 0 is straight at it. Adds how far off centre the irises sit
 * in the eyes to how far the head is turned (the nose against the middle of the cheeks).
 */
export function gazeAway(points: Float32Array): number {
    const eyes =
        (irisOffset(points, MESH.rightEyeUpper, MESH.rightEyeLower, MESH.rightIris[0]) +
            irisOffset(points, MESH.leftEyeUpper, MESH.leftEyeLower, MESH.leftIris[0])) /
        2;
    const right = pointAt(points, 234);
    const left = pointAt(points, 454);
    const nose = pointAt(points, 1);
    const middle = { x: (right.x + left.x) / 2, y: (right.y + left.y) / 2 };
    const turn = distance(nose, middle) / (distance(right, left) || 1);
    return eyes + 0.5 * turn;
}
