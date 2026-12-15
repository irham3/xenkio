// Lists every page, its data files and every file the app loads from /_next/static so the "save for offline
// use" button can download them all, including code that a page only loads after a click. Also writes
// offline-tools.json: for each tool page, the chunks it can load (found by following chunk names through the
// built files), so a tool can save its own code the first time it opens.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';

function walk(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
    );
}

const url = (file) => '/' + relative('out', file).split(sep).join('/');

// A page is an .html file with a .txt twin: the data Next loads when you follow a link to it. The same
// kind of data is split by segment into __next.*.txt files.
const exported = walk('out');
const hasTwin = (file) => existsSync(file.replace(/\.txt$/, '.html'));
const pageData = exported.filter(
    (file) => file.endsWith('.txt') && (basename(file).startsWith('__next.') || hasTwin(file)),
);
const pages = pageData
    .filter((file) => hasTwin(file) && basename(file) !== '_not-found.txt')
    .map((file) =>
        url(file)
            .replace(/\.txt$/, '')
            .replace(/^\/index$/, '/'),
    );

// Pictures and the app manifest, which a page shows without any script asking for them first.
const artwork = [
    ...walk('out/art'),
    ...exported.filter((file) => /^out[\\/][^\\/]+\.(svg|png|ico|webmanifest)$/.test(file)),
];

// Engines bundled as chunks are downloads the visitor chooses (src/lib/downloads), not page code.
const staticFiles = walk('out/_next/static');
const rnnoise = staticFiles.filter(
    (file) => file.endsWith('.js') && statSync(file).size > 1_000_000 && readFileSync(file, 'utf8').includes('rnnoise'),
);
if (rnnoise.length === 0) throw new Error('The RNNoise chunk was not found in out/_next/static');
const entry = (file) => [url(file), statSync(file).size];
writeFileSync('out/offline-engines.json', JSON.stringify({ rnnoise: rnnoise.map(entry) }));

// Bundled with onnxruntime-web but never asked for: every session points at the runtime on jsdelivr.
const unused = (file) => /[\\/]ort-wasm[^\\/]*\.wasm$/.test(file);
const separate = new Set([...rnnoise, ...staticFiles.filter(unused)].map(url));

// pdf.js asks for a standard font only when a PDF needs it, and the caption font is fetched only when captions
// are burned into a video, so both are saved with the app.
const assets = [
    ...staticFiles,
    ...walk('out/vendor/pdfjs'),
    ...walk('out/fonts'),
    'out/gif.worker.js',
    ...artwork,
].filter((file) => !separate.has(url(file)));
const pageFile = (page) => join('out', page === '/' ? 'index.html' : `${page}.html`);
writeFileSync(
    'out/offline-manifest.json',
    JSON.stringify([
        ...pages.map((page) => [page, statSync(pageFile(page)).size]),
        ...[...pageData, ...assets].map(entry),
    ]),
);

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
    return [...seen]
        .filter((name) => existsSync(join('out/_next', name)))
        .map((name) => `/_next/${name}`)
        .filter((path) => !separate.has(path));
}

const tools = {};
for (const entry of readdirSync('out/tools')) {
    if (!entry.endsWith('.html')) continue;
    tools[`/tools/${entry.slice(0, -5)}`] = closure(refs(readFileSync(join('out/tools', entry), 'utf8')));
}
writeFileSync('out/offline-tools.json', JSON.stringify(tools));
