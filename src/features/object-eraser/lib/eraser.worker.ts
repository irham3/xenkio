import { MODEL_SIZE } from '../constants';
import type { WorkerRequest, WorkerResponse } from '../types';
import { failureMessage, inpaint, type InpaintEvents } from './inpaint';
import { composite, stripAlpha } from './region';

type Fill = Extract<WorkerRequest, { type: 'fill' }>;
type Blend = Extract<WorkerRequest, { type: 'blend' }>;

const post = (message: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

const eventsFor = (id: number): InpaintEvents => ({
    download: (loaded, total) => post({ type: 'download', id, loaded, total }),
    working: () => post({ type: 'working', id }),
});

function canvas2d(width: number, height: number) {
    const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser cannot draw images in the background. Try Chrome, Edge or Firefox.');
    return context;
}

/** The model's last answer, drawn once and scaled into each strip. */
let answer: OffscreenCanvas | null = null;

async function fill({ id, model, image, hole }: Fill) {
    const mask = new Uint8Array(hole);
    const holes = new Uint8Array(MODEL_SIZE * MODEL_SIZE);
    for (let p = 0; p < holes.length; p++) holes[p] = mask[p * 4 + 3] > 0 ? 1 : 0;
    const result = await inpaint(model, new Uint8Array(image), holes, eventsFor(id));
    const context = canvas2d(MODEL_SIZE, MODEL_SIZE);
    context.putImageData(new ImageData(result, MODEL_SIZE, MODEL_SIZE), 0, 0);
    answer = context.canvas;
    post({ type: 'done', id });
}

async function blend({ id, crop, strip, padded, radius, pixels, paint }: Blend) {
    if (!answer) throw new Error('There is no answer to blend.');
    const context = canvas2d(strip.width, strip.height);
    context.imageSmoothingQuality = 'high';
    // The whole answer, scaled to the crop and moved so that only this strip lands on the canvas.
    context.drawImage(answer, crop.x - strip.x, crop.y - strip.y, crop.width, crop.height);
    const data = new Uint8ClampedArray(pixels);
    const generated = context.getImageData(0, 0, strip.width, strip.height).data;
    composite(data, generated, stripAlpha(new Uint8Array(paint), padded, strip, radius));
    post({ type: 'done', id, pixels }, [pixels]);
}

self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
    (data.type === 'fill' ? fill(data) : blend(data)).catch((error: unknown) => {
        post({ type: 'error', id: data.id, message: failureMessage(error, 'Erasing failed in this browser.') });
    });
};
