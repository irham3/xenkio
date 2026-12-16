// Runs the Squoosh AVIF or JPEG XL codec (from jSquash) off the main thread. One copy is served from
// /vendor/avif and one from /vendor/jxl, next to the codec files it imports. The package's own encode.js
// is not used: it imports wasm-feature-detect by name and switches to multithreaded builds.
import { defaultOptions } from './meta.js';

const loaded = new Map();

function load(name) {
    let codec = loaded.get(name);
    if (!codec) {
        codec = import(`./${name}.js`).then(({ default: factory }) => factory({ noInitialRun: true }));
        loaded.set(name, codec);
    }
    return codec;
}

self.onmessage = async ({ data: { id, format, pixels, width, height, quality, bytes } }) => {
    try {
        if (bytes) {
            const codec = await load(`${format}_dec`);
            // The AVIF decoder also takes a bit depth; the JPEG XL one takes the file alone.
            const image = format === 'avif' ? codec.decode(bytes, 8) : codec.decode(bytes);
            if (!image) throw new Error('This file could not be decoded.');
            const result = { pixels: image.data.buffer, width: image.width, height: image.height };
            self.postMessage({ id, ...result }, [result.pixels]);
            return;
        }
        const codec = await load(`${format}_enc`);
        const output = codec.encode(new Uint8Array(pixels), width, height, { ...defaultOptions, quality });
        if (!output) throw new Error('Encoding failed.');
        self.postMessage({ id, bytes: output.buffer }, [output.buffer]);
    } catch (error) {
        self.postMessage({ id, error: error instanceof Error ? error.message : String(error), crashed: true });
    }
};
