// Traces pixels with vtracer off the main thread. Served from /vendor/vtracer, next to the files it loads.
/* global importScripts */
const engine = (async () => {
    const wasm = await (await fetch('vtracer_wasm_bg.wasm')).arrayBuffer();
    // The package is built for Node: give its loader the two Node things it asks for
    self.exports = {};
    self.__dirname = '.';
    self.require = () => ({ readFileSync: () => wasm });
    importScripts('vtracer_wasm.js');
    return self.exports;
})();

self.onmessage = async ({ data: { pixels, width, height, options } }) => {
    try {
        self.postMessage({ svg: (await engine).vectorize_rgba(pixels, width, height, options) });
    } catch (error) {
        self.postMessage({ error: error instanceof Error ? error.message : String(error) });
    }
};
