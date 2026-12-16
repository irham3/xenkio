// Holds one SQLite database (sql.js) off the main thread. Served from /vendor/sqlite, next to the files it loads.
/* global importScripts, initSqlJs, openViewer */
importScripts('sql-wasm.js', 'sqlite-core.js');

const engine = initSqlJs({ locateFile: (name) => name });
let viewer;

self.onmessage = async ({ data: { id, op, args } }) => {
    try {
        if (op === 'open') viewer = openViewer(await engine, new Uint8Array(args[0]));
        const result = op === 'open' ? viewer.schema() : viewer[op](...args);
        self.postMessage({ id, result });
    } catch (error) {
        self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
    }
};
