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

export type WorkerRequest =
    /** Runs the model on a crop brought to model size; the worker keeps the answer for the blends that follow. */
    | {
          type: 'fill';
          id: number;
          model: EraseModelId;
          /** RGBA of the crop at model size. */
          image: ArrayBuffer;
          /** RGBA at model size, opaque where the model should paint. */
          hole: ArrayBuffer;
      }
    /** Blends one strip of the last answer into the picture. */
    | {
          type: 'blend';
          id: number;
          crop: Box;
          strip: Box;
          /** The strip with the margin the soft edge needs around it. */
          padded: Box;
          radius: number;
          /** RGBA pixels of the strip. */
          pixels: ArrayBuffer;
          /** One byte per pixel of `padded`, 1 where this run should replace the picture. */
          paint: ArrayBuffer;
      };

export type WorkerResponse =
    | { type: 'download'; id: number; loaded: number; total: number }
    | { type: 'working'; id: number }
    | { type: 'done'; id: number; pixels?: ArrayBuffer }
    | { type: 'error'; id: number; message: string };
