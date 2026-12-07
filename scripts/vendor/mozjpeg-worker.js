// Runs MozJPEG off the main thread. Served from /vendor/mozjpeg next to the codec files it imports.
import encode, { init } from './encode.js';

let ready;

self.onmessage = async ({ data: { id, pixels, width, height, quality } }) => {
    try {
        ready ??= init();
        await ready;
        const bytes = await encode({ data: new Uint8ClampedArray(pixels), width, height }, { quality });
        self.postMessage({ id, bytes }, [bytes]);
    } catch (error) {
        self.postMessage({ id, error: String(error) });
    }
};
