// Subsets fonts with HarfBuzz and writes WOFF2 off the main thread. Served from /vendor/font.
/* global importScripts, subsetFont */
const woff2Ready = new Promise((resolve) => {
    self.Module = { onRuntimeInitialized: resolve };
});
importScripts('woff2.js', 'font-core.js');

const harfbuzz = WebAssembly.instantiateStreaming(fetch('harfbuzz-subset.wasm')).then(({ instance }) => {
    instance.exports._initialize();
    return instance.exports;
});

self.onmessage = async ({ data: { id, op, args } }) => {
    try {
        let result;
        if (op === 'subset') {
            result = subsetFont(await harfbuzz, args[0], args[1]);
        } else {
            await woff2Ready;
            const compressed = self.Module.compress(args[0]);
            if (compressed === false) throw new Error('This font could not be written as WOFF2.');
            // A copy, as the encoder hands out a view of its own memory
            result = new Uint8Array(compressed);
        }
        self.postMessage({ id, result }, [result.buffer]);
    } catch (error) {
        self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
    }
};
