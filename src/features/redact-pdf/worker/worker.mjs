// Runs MuPDF off the main thread. Served from /vendor/mupdf next to the engine it imports.
const engine = Promise.all([import('./mupdf.js'), import('./redact-core.mjs')]);
engine.then(
    () => self.postMessage({ ready: true }),
    (error) => self.postMessage({ error: String(error) }),
);

self.onmessage = async ({ data: { bytes, request } }) => {
    try {
        const [mupdf, { redact }] = await engine;
        const result = redact(mupdf, bytes, request);
        self.postMessage({ result }, [result.bytes.buffer]);
    } catch (error) {
        self.postMessage({ error: String(error) });
    }
};
