import { failureMessage, inpaint } from '@/features/object-eraser/lib/inpaint';
import { EXTEND_MODEL } from '../constants';
import type { WorkCanvas, WorkerRequest, WorkerResponse } from '../types';
import { extend } from './plan';

const post = (message: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

/** The rough pass is quick: one or two squares. It counts for this share of the progress bar. */
const GUIDE_SHARE = 0.15;

function enlarge(pixels: Uint8ClampedArray<ArrayBuffer>, from: WorkCanvas, to: WorkCanvas) {
    const small = new OffscreenCanvas(from.width, from.height).getContext('2d');
    const large = new OffscreenCanvas(to.width, to.height).getContext('2d', { willReadFrequently: true });
    if (!small || !large) throw new Error('This browser cannot draw images in the background.');
    small.putImageData(new ImageData(pixels, from.width, from.height), 0, 0);
    large.imageSmoothingQuality = 'high';
    large.drawImage(small.canvas, 0, 0, to.width, to.height);
    return large.getImageData(0, 0, to.width, to.height).data;
}

self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
    const { id, fine, coarse } = data;
    const events = {
        download: (loaded: number, total: number) => post({ type: 'download', id, loaded, total }),
        working: () => {},
    };
    const fill = (image: Uint8ClampedArray, holes: Uint8Array) => inpaint(EXTEND_MODEL, image, holes, events);
    const run = async () => {
        const rough = new Uint8ClampedArray(coarse.pixels);
        await extend(rough, new Uint8Array(coarse.known), coarse.width, coarse.height, fill, (done) =>
            post({ type: 'progress', id, done: done * GUIDE_SHARE }),
        );
        const pixels = new Uint8ClampedArray(fine.pixels);
        await extend(
            pixels,
            new Uint8Array(fine.known),
            fine.width,
            fine.height,
            fill,
            (done) => post({ type: 'progress', id, done: GUIDE_SHARE + done * (1 - GUIDE_SHARE) }),
            undefined,
            enlarge(rough, coarse, fine),
        );
        return pixels;
    };
    run()
        .then((pixels) => post({ type: 'done', id, pixels: pixels.buffer }, [pixels.buffer]))
        .catch((error: unknown) => {
            post({ type: 'error', id, message: failureMessage(error, 'Extending failed in this browser.') });
        });
};
