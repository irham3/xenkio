import { context2d, createCanvas } from '@/lib/canvas-image';
import type { Face } from '@/lib/face-landmarks/landmarker';
import { centreOf } from '@/lib/face-landmarks/mesh';
import type { Pixels } from '@/lib/face-landmarks/warp';
import { faceSquare, photoToSquare, sourceEyeRatio, squareToPhoto } from './crop';
import { INPUT_SIDE, OPENNESS, OUTPUT_SIDE, type Openness } from './models';
import type { WorkerRequest, WorkerResponse } from './types';

/** The face with its eyes opened: the part of the photo around it, and the face's points in that part. */
export interface OpenedFace {
    pixels: Pixels;
    points: Float32Array;
}

interface Pending {
    resolve: (pixels: Uint8ClampedArray) => void;
    reject: (error: Error) => void;
    onNote?: (note: string) => void;
}

let worker: Worker | null = null;
const pending = new Map<number, Pending>();
let nextId = 1;

function getWorker(): Worker {
    if (worker) return worker;
    worker = new Worker(new URL('./open-eyes.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
        const job = pending.get(data.id);
        if (!job) return;
        if (data.type === 'device') {
            if (data.note) job.onNote?.(data.note);
            return;
        }
        pending.delete(data.id);
        if (data.type === 'done') job.resolve(new Uint8ClampedArray(data.pixels));
        else job.reject(new Error(data.message));
    };
    return worker;
}

/** The face square as the models read it: RGB planes of 0 to 1. */
function squareInput(photo: HTMLCanvasElement, face: Face): Float32Array {
    const square = faceSquare(face.points);
    // Drawn at the model's output size first, then shrunk, as LivePortrait does.
    const large = createCanvas(OUTPUT_SIDE, OUTPUT_SIDE);
    const largeContext = context2d(large);
    largeContext.setTransform(...photoToSquare(square, OUTPUT_SIDE));
    largeContext.drawImage(photo, 0, 0);
    const small = createCanvas(INPUT_SIDE, INPUT_SIDE);
    const context = context2d(small);
    context.imageSmoothingQuality = 'high';
    context.drawImage(large, 0, 0, INPUT_SIDE, INPUT_SIDE);
    const { data } = context.getImageData(0, 0, INPUT_SIDE, INPUT_SIDE);
    const plane = INPUT_SIDE * INPUT_SIDE;
    const input = new Float32Array(plane * 3);
    for (let at = 0; at < plane; at++) {
        input[at] = data[at * 4] / 255;
        input[plane + at] = data[at * 4 + 1] / 255;
        input[2 * plane + at] = data[at * 4 + 2] / 255;
    }
    return input;
}

/** The photo around the face with the opened square drawn back over it. */
function pasteBack(photo: HTMLCanvasElement, face: Face, opened: Uint8ClampedArray): OpenedFace {
    const square = faceSquare(face.points);
    const reach = (square.side / 2) * Math.SQRT2;
    const left = Math.max(0, Math.floor(square.centre.x - reach));
    const top = Math.max(0, Math.floor(square.centre.y - reach));
    const right = Math.min(photo.width, Math.ceil(square.centre.x + reach));
    const bottom = Math.min(photo.height, Math.ceil(square.centre.y + reach));
    const region = createCanvas(right - left, bottom - top);
    const context = context2d(region);
    context.drawImage(photo, -left, -top);
    const result = createCanvas(OUTPUT_SIDE, OUTPUT_SIDE);
    context2d(result).putImageData(new ImageData(new Uint8ClampedArray(opened), OUTPUT_SIDE, OUTPUT_SIDE), 0, 0);
    const [a, b, c, d, e, f] = squareToPhoto(square, OUTPUT_SIDE);
    context.setTransform(a, b, c, d, e - left, f - top);
    context.imageSmoothingQuality = 'high';
    context.drawImage(result, 0, 0);
    const points = face.points.map((value, index) => value - (index % 2 === 0 ? left : top));
    return { pixels: context2d(region).getImageData(0, 0, region.width, region.height), points };
}

/**
 * Opens the closed eyes of one face with LivePortrait, from this photo alone. `face` names the face so a
 * new openness skips reading it again. `onNote` hears why it runs slower, when it does.
 */
export function openEyes(
    photo: HTMLCanvasElement,
    face: Face,
    key: string,
    openness: Openness,
    onNote?: (note: string) => void,
): Promise<OpenedFace> {
    const id = nextId++;
    const [a, b, c, d, e, f] = photoToSquare(faceSquare(face.points), 1);
    const eye = (indices: number[]) => {
        const { x, y } = centreOf(face.points, indices);
        return { x: a * x + c * y + e, y: b * x + d * y + f };
    };
    const request: WorkerRequest = {
        type: 'run',
        id,
        face: key,
        input: squareInput(photo, face),
        sourceRatio: sourceEyeRatio(face.points),
        eyes: [eye([33, 159, 133, 145]), eye([263, 386, 362, 374])],
        targetRatio: OPENNESS[openness],
    };
    return new Promise<Uint8ClampedArray>((resolve, reject) => {
        pending.set(id, { resolve, reject, onNote });
        getWorker().postMessage(request, [request.input.buffer]);
    }).then((opened) => pasteBack(photo, face, opened));
}
