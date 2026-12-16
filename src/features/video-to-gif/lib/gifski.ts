/** The high colour quality encoder: ffmpeg writes the frames as PAM images and gifski turns them into the GIF. */
import { enginePath } from '@/lib/engine-path';

export interface Frames {
    /** RGBA pixels of every frame, one after another. */
    pixels: Uint8Array<ArrayBuffer>;
    count: number;
    width: number;
    height: number;
}

/** More raw pixels than this do not fit in a browser tab while gifski works on them. */
export const MAX_FRAME_BYTES = 400 * 1024 * 1024;

const HEADER_END = 'ENDHDR\n';

/** Reads RGBA PAM images written back to back. The pixels are moved together in place, not copied. */
export function parsePam(data: Uint8Array<ArrayBuffer>): Frames {
    const decoder = new TextDecoder();
    let offset = 0;
    let length = 0;
    let count = 0;
    let width = 0;
    let height = 0;
    while (offset < data.length) {
        // The header is a few short lines, far less than this
        const header = decoder.decode(data.subarray(offset, offset + 200));
        const end = header.indexOf(HEADER_END);
        width = Number(/WIDTH (\d+)/.exec(header)?.[1]);
        height = Number(/HEIGHT (\d+)/.exec(header)?.[1]);
        const start = offset + end + HEADER_END.length;
        const size = width * height * 4;
        if (end < 0 || !size || start + size > data.length) throw new Error('The video frames could not be read.');
        data.copyWithin(length, start, start + size);
        length += size;
        offset = start + size;
        count++;
    }
    return { pixels: data.subarray(0, length), count, width, height };
}

/** Encodes the frames in a worker of their own, so stopping it only has to end the worker. */
export function encodeWithGifski(frames: Frames, fps: number, signal: AbortSignal): Promise<ArrayBuffer> {
    signal.throwIfAborted();
    const worker = new Worker(enginePath('/vendor/gifski/worker.js'), { type: 'module' });
    const { pixels, count, width, height } = frames;
    return new Promise<ArrayBuffer>((resolve, reject) => {
        const stop = () => reject(signal.reason);
        signal.addEventListener('abort', stop, { once: true });
        worker.onmessage = ({ data }: MessageEvent<{ gif?: ArrayBuffer; error?: string }>) => {
            signal.removeEventListener('abort', stop);
            if (data.gif) resolve(data.gif);
            else reject(new Error(data.error));
        };
        worker.onerror = () => reject(new Error('The GIF encoder failed to start'));
        worker.postMessage({ pixels: pixels.buffer, count, width, height, fps }, [pixels.buffer]);
    }).finally(() => worker.terminate());
}
