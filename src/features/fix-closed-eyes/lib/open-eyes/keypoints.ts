/** What LivePortrait's motion model reads from a face. Pitch, yaw and roll are 66 bins of 3 degrees. */
export interface Motion {
    pitch: Float32Array;
    yaw: Float32Array;
    roll: Float32Array;
    t: Float32Array;
    exp: Float32Array;
    scale: number;
    kp: Float32Array;
}

/** The angle the bins point to, in degrees: their softmax-weighted average. */
export function binsToDegrees(bins: Float32Array): number {
    const top = Math.max(...bins);
    let sum = 0;
    let weighted = 0;
    bins.forEach((value, index) => {
        const weight = Math.exp(value - top);
        sum += weight;
        weighted += weight * index;
    });
    return (weighted / sum) * 3 - 97.5;
}

/** LivePortrait's head rotation, transposed so keypoints (rows) multiply it from the left. */
function rotation(pitch: number, yaw: number, roll: number): number[][] {
    const [p, y, r] = [pitch, yaw, roll].map((degrees) => (degrees * Math.PI) / 180);
    const rx = [
        [1, 0, 0],
        [0, Math.cos(p), -Math.sin(p)],
        [0, Math.sin(p), Math.cos(p)],
    ];
    const ry = [
        [Math.cos(y), 0, Math.sin(y)],
        [0, 1, 0],
        [-Math.sin(y), 0, Math.cos(y)],
    ];
    const rz = [
        [Math.cos(r), -Math.sin(r), 0],
        [Math.sin(r), Math.cos(r), 0],
        [0, 0, 1],
    ];
    const times = (a: number[][], b: number[][]) =>
        a.map((row) => [0, 1, 2].map((column) => row.reduce((sum, value, k) => sum + value * b[k][column], 0)));
    const turned = times(times(rz, ry), rx);
    return [0, 1, 2].map((row) => [0, 1, 2].map((column) => turned[column][row]));
}

/** The 21 keypoints as the face holds them: scale × (kp · R + exp) + t, with no shift in depth. */
export function posedKeypoints({ pitch, yaw, roll, t, exp, scale, kp }: Motion): Float32Array {
    const r = rotation(binsToDegrees(pitch), binsToDegrees(yaw), binsToDegrees(roll));
    const out = new Float32Array(63);
    for (let point = 0; point < 21; point++) {
        for (let axis = 0; axis < 3; axis++) {
            let turned = 0;
            for (let k = 0; k < 3; k++) turned += kp[point * 3 + k] * r[k][axis];
            out[point * 3 + axis] = (turned + exp[point * 3 + axis]) * scale + (axis < 2 ? t[axis] : 0);
        }
    }
    return out;
}
