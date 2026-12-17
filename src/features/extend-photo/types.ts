import type { EraseModelId } from '@/features/object-eraser/types';

/** Pixels added on each side of the picture, at its full size. */
export interface Sides {
    left: number;
    right: number;
    top: number;
    bottom: number;
}

/** Where the picture sits along the side that grows: at the start, in the middle or at the end. */
export type Anchor = 0 | 0.5 | 1;

/** How large the canvas is that the model works on. */
export type Detail = 'standard' | 'detailed';

export type FrameId = '1:1' | '4:5' | '3:4' | '2:3' | '9:16' | '16:9' | '3:2' | '4:3' | '21:9' | 'custom';

/** A canvas for the model: RGBA pixels and one byte per pixel, 1 where the picture is known. */
export interface WorkCanvas {
    width: number;
    height: number;
    pixels: ArrayBuffer;
    known: ArrayBuffer;
}

export type WorkerRequest = {
    type: 'extend';
    id: number;
    model: EraseModelId;
    /** The canvas filled at the chosen detail. */
    fine: WorkCanvas;
    /** The same canvas small enough for one model square, filled first as a rough guide. */
    coarse: WorkCanvas;
};

export type WorkerResponse =
    | { type: 'download'; id: number; loaded: number; total: number }
    /** `done` is the share of new pixels drawn so far, 0 to 1. */
    | { type: 'progress'; id: number; done: number }
    | { type: 'done'; id: number; pixels: ArrayBuffer }
    | { type: 'error'; id: number; message: string };
