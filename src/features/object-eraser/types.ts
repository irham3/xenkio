export type EraseModelId = 'best' | 'quick';
export type OutputFormat = 'image/png' | 'image/webp' | 'image/jpeg';

export interface Point {
    x: number;
    y: number;
}

/** One brush stroke, in image pixels. */
export interface Stroke {
    points: Point[];
    radius: number;
}

export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}

export type WorkerRequest = {
    type: 'run';
    id: number;
    model: EraseModelId;
    width: number;
    height: number;
    /** RGBA pixels of the crop. */
    pixels: ArrayBuffer;
    /** One byte per crop pixel, 1 where this run should replace the picture. */
    paint: ArrayBuffer;
    /** One byte per crop pixel, 1 for every painted pixel, so the model never copies another marked object. */
    allPaint: ArrayBuffer;
};

export type WorkerResponse =
    | { type: 'download'; id: number; loaded: number; total: number }
    | { type: 'working'; id: number }
    | { type: 'done'; id: number; pixels: ArrayBuffer }
    | { type: 'error'; id: number; message: string };
