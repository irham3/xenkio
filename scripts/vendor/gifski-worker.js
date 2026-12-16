// Runs gifski (from gifski-wasm) off the main thread. Served from /vendor/gifski, next to the files it imports.
// The single-threaded build: the multithreaded one needs cross-origin isolation headers.
import init, { encode } from './gifski_wasm.js';

self.onmessage = async ({ data: { pixels, count, width, height, fps } }) => {
    try {
        await init();
        const gif = encode(new Uint8Array(pixels), count, width, height, fps, undefined, 100).slice().buffer;
        self.postMessage({ gif }, [gif]);
    } catch (error) {
        self.postMessage({ error: error instanceof Error ? error.message : String(error) });
    }
};
