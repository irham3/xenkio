// Lists every page, its data files and every file the app loads from /_next/static so the "save for offline
// use" button can download them all, including code that a page only loads after a click. Also writes
// offline-tools.json: for each tool page, the chunks it can load (found by following chunk names through the
// built files), so a tool can save its own code the first time it opens.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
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

// pdf.js asks for a standard font only when a PDF needs it, so they are saved with the app.
const assets = [...walk('out/_next/static'), ...walk('out/vendor/pdfjs'), 'out/gif.worker.js', ...artwork];
writeFileSync('out/offline-manifest.json', JSON.stringify([...pages, ...[...pageData, ...assets].map(url)]));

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
