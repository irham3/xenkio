// Reads one archive off the main thread. Served from /vendor/libarchive, next to the files it loads.
import './jszip.min.js';
import { wasm } from './libarchive.js';
import { createArchiveReader } from './archive-core.js';

const reader = createArchiveReader(wasm);
let bytes;

const binary = (pieces) => new Blob(pieces, { type: 'application/octet-stream' });

/** Paths that collide after cleaning still each get their own place in the ZIP. */
function unique(path, taken) {
    let name = path;
    for (let copy = 2; taken.has(name); copy++) name = path.replace(/(\.[^./]*)?$/, ` (${copy})$1`);
    taken.add(name);
    return name;
}

const operations = {
    open(buffer) {
        bytes = new Uint8Array(buffer);
        return reader.list(bytes);
    },
    file(index, password) {
        const [entry] = reader.extract(bytes, password, new Set([index]));
        return binary(entry.pieces);
    },
    zip(password) {
        const zip = new self.JSZip();
        const taken = new Set();
        for (const { path, pieces } of reader.extract(bytes, password, null)) {
            zip.file(unique(path, taken), binary(pieces));
        }
        return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 1 } });
    },
};

self.onmessage = async ({ data: { id, op, args } }) => {
    try {
        self.postMessage({ id, result: await operations[op](...args) });
    } catch (error) {
        self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
    }
};
// Messages sent while the engine was still loading would be lost, so the page waits for this.
self.postMessage({ ready: true });
