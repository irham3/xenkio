// Functional end-to-end flows against the production build in out/, run with the network OFF.
//
//   npm run build && npm run test:e2e            all flows in scripts/qa/e2e/
//   npm run test:e2e -- pdf                      only flow files whose name contains "pdf"
//
// A flow file default-exports async ({ page, origin, check, fixture }) and opens its own tool page.
// The page is warmed online first (service worker saves it), then the context goes offline.
// Needs a Chromium that playwright-core finds, or QA_CHROMIUM.
import { createServer } from 'node:http';
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = join(root, 'out');
const flowDir = join(root, 'scripts/qa/e2e');
const filter = process.argv[2];
const MIME = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.wasm': 'application/wasm',
    '.txt': 'text/plain',
    '.webmanifest': 'application/manifest+json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
};

async function find(pathname) {
    const base = join(outDir, normalize(decodeURIComponent(pathname)));
    if (!base.startsWith(outDir)) return null;
    for (const candidate of [base, `${base}.html`, join(base, 'index.html')]) {
        if ((await stat(candidate).catch(() => null))?.isFile()) return candidate;
    }
    return null;
}

const server = await new Promise((done) => {
    const s = createServer(async (request, response) => {
        const { pathname } = new URL(request.url, 'http://localhost');
        const file = await find(pathname);
        if (!file) return void response.writeHead(404).end('not found');
        const headers = { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' };
        if (pathname.startsWith('/tools/video-compressor')) {
            headers['Cross-Origin-Embedder-Policy'] = 'require-corp';
            headers['Cross-Origin-Opener-Policy'] = 'same-origin';
        }
        response.writeHead(200, headers).end(await readFile(file));
    });
    s.listen(0, () => done(s));
});
const origin = `http://localhost:${server.address().port}`;

let passed = 0;
let failed = 0;
const check = (name, ok, detail = '') => {
    if (ok) passed++;
    else failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`);
};
const fixture = (name) => join(root, 'scripts/qa/fixtures', name);

try {
    const files = (await readdir(flowDir)).filter((f) => f.endsWith('.mjs') && (!filter || f.includes(filter))).sort();
    for (const file of files) {
        // One browser per flow: with a shared one, a click hung now and then on the Linux runner after many flows.
        const browser = await chromium.launch({ executablePath: process.env.QA_CHROMIUM || undefined });
        const context = await browser.newContext({ acceptDownloads: true });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        const label = file.replace(/\.mjs$/, '');
        try {
            const flow = (await import(pathToFileURL(join(flowDir, file)))).default;
            await flow({ page, context, origin, fixture, check: (n, ok, d) => check(`${label}: ${n}`, ok, d) });
        } catch (error) {
            check(`${label}: flow ran`, false, String(error.message).split('\n')[0]);
        }
        check(`${label}: no uncaught page errors`, errors.length === 0, errors[0] ?? '');
        await browser.close().catch(() => undefined);
    }
} finally {
    server.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 && passed > 0 ? 0 : 1);
