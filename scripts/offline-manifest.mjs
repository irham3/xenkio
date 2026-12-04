// Lists every file the app loads from /_next/static so the "save for offline use" button can download
// them all, including code that a page only loads after a click.
import { readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

function walk(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
    );
}

const files = [...walk('out/_next/static'), 'out/gif.worker.js'].map((file) => '/' + relative('out', file).split(sep).join('/'));
writeFileSync('out/offline-manifest.json', JSON.stringify(files));
