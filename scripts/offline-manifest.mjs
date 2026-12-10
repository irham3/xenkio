// Lists every file the app loads from /_next/static so the "save for offline use" button can download
// them all, including code that a page only loads after a click. Also writes offline-tools.json: for each
// tool page, the chunks it can load (found by following chunk names through the built files), so a tool
// can save its own code the first time it opens.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

function walk(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
    );
}

// pdf.js asks for a standard font only when a PDF needs it, so they are saved with the app.
const files = [...walk('out/_next/static'), ...walk('out/vendor/pdfjs'), 'out/gif.worker.js'].map(
    (file) => '/' + relative('out', file).split(sep).join('/'),
);
writeFileSync('out/offline-manifest.json', JSON.stringify(files));

const CHUNK_NAME = /static\/(?:chunks|media)\/[\w.-]+\.(?:m?js|wasm|css|woff2)/g;
const refs = (text) => text.match(CHUNK_NAME) ?? [];

function closure(seed) {
    const seen = new Set();
    for (const queue = [...seed]; queue.length > 0;) {
        const name = queue.pop();
        if (seen.has(name)) continue;
        seen.add(name);
        const file = join('out/_next', name);
        if (/\.m?js$/.test(name) && existsSync(file)) queue.push(...refs(readFileSync(file, 'utf8')));
    }
    return [...seen].filter((name) => existsSync(join('out/_next', name))).map((name) => `/_next/${name}`);
}

const tools = {};
for (const entry of readdirSync('out/tools')) {
    if (!entry.endsWith('.html')) continue;
    tools[`/tools/${entry.slice(0, -5)}`] = closure(refs(readFileSync(join('out/tools', entry), 'utf8')));
}
writeFileSync('out/offline-tools.json', JSON.stringify(tools));
