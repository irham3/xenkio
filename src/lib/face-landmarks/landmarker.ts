import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { assertDownloaded } from '@/lib/downloads';
import { enginePath } from '@/lib/engine-path';
import { whenCachingReady } from '@/lib/service-worker';

/** The id of the face landmark model in the download catalogue. */
export const FACE_MESH_DOWNLOAD = 'face-mesh';
/** MediaPipe Face Landmarker (Apache-2.0): a face finder plus 478 points per face. Version 1 is fixed. */
export const FACE_MESH_MODEL_URL =
    'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
export const FACE_MESH_MODEL_BYTES = 3_758_596;
export const FACE_MESH_WASM_DIR = '/vendor/mediapipe-vision';
export const FACE_MESH_WASM_FILES: [string, number][] = [
    ['vision_wasm_internal.js', 336_883],
    ['vision_wasm_internal.wasm', 14_754_812],
];

/** One face: 478 points in the picture's pixels, x then y. */
export interface Face {
    points: Float32Array;
    /** The smallest box around the points. */
    box: { x: number; y: number; width: number; height: number };
}

let landmarker: Promise<FaceLandmarker> | null = null;

async function createLandmarker(): Promise<FaceLandmarker> {
    await assertDownloaded(FACE_MESH_DOWNLOAD);
    await whenCachingReady();
    const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
    const fileset = await FilesetResolver.forVisionTasks(enginePath(FACE_MESH_WASM_DIR));
    const options = (delegate: 'GPU' | 'CPU') => ({
        baseOptions: { modelAssetPath: FACE_MESH_MODEL_URL, delegate },
        runningMode: 'IMAGE' as const,
        numFaces: 20,
        minFaceDetectionConfidence: 0.4,
    });
    try {
        return await FaceLandmarker.createFromOptions(fileset, options('GPU'));
    } catch {
        // No WebGL 2 here: the processor is slower but gives the same points.
        return FaceLandmarker.createFromOptions(fileset, options('CPU'));
    }
}

export function loadFaceLandmarker(): Promise<FaceLandmarker> {
    if (!landmarker) {
        landmarker = createLandmarker();
        // Let a failed download be retried.
        landmarker.catch(() => {
            landmarker = null;
        });
    }
    return landmarker;
}

/** The longest side the face finder is shown. Points are scaled back to the picture's own size. */
const DETECT_SIDE = 1536;

/** Finds every face in a picture, largest first. */
export async function findFaces(image: HTMLCanvasElement): Promise<Face[]> {
    const finder = await loadFaceLandmarker();
    const { width, height } = image;
    const scale = Math.min(1, DETECT_SIDE / Math.max(width, height));
    let input: HTMLCanvasElement = image;
    if (scale < 1) {
        input = document.createElement('canvas');
        input.width = Math.round(width * scale);
        input.height = Math.round(height * scale);
        const context = input.getContext('2d');
        if (!context) throw new Error('This browser could not draw the picture.');
        context.drawImage(image, 0, 0, input.width, input.height);
    }
    const { faceLandmarks } = finder.detect(input);
    return faceLandmarks
        .map((landmarks) => {
            const points = new Float32Array(landmarks.length * 2);
            let left = Infinity;
            let top = Infinity;
            let right = -Infinity;
            let bottom = -Infinity;
            landmarks.forEach(({ x, y }, index) => {
                const px = x * width;
                const py = y * height;
                points[index * 2] = px;
                points[index * 2 + 1] = py;
                left = Math.min(left, px);
                top = Math.min(top, py);
                right = Math.max(right, px);
                bottom = Math.max(bottom, py);
            });
            return { points, box: { x: left, y: top, width: right - left, height: bottom - top } };
        })
        .sort((a, b) => b.box.width * b.box.height - a.box.width * a.box.height);
}
