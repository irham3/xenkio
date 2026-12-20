import type { Point } from '@/lib/face-landmarks/mesh';

export type Device = 'webgpu' | 'wasm';

export type WorkerRequest = {
    type: 'run';
    id: number;
    /** Names the face, so a new openness reuses what was read from it. */
    face: string;
    /** The face square, RGB planes of 0 to 1, 256 × 256. */
    input: Float32Array;
    /** How open the eyes are now, on LivePortrait's scale. */
    sourceRatio: number;
    eyes: [Point, Point];
    /** How open they should be. */
    targetRatio: number;
};

export type WorkerResponse =
    | { type: 'device'; id: number; device: Device; note?: string }
    /** The face square with the eyes opened, RGBA, 512 × 512. */
    | { type: 'done'; id: number; device: Device; pixels: ArrayBuffer }
    | { type: 'error'; id: number; message: string };
