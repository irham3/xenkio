// PDF Compressor benchmark: output bytes, milliseconds and whether the text is still selectable.
//
//   npm run build && node scripts/qa/bench-pdf-compress.mjs                 synthetic one-page PDF
//   node scripts/qa/bench-pdf-compress.mjs --dir <folder>                   every .pdf in a folder
//   node scripts/qa/bench-pdf-compress.mjs --target 150                     also run "Get under 150 KB"
//
// Drives the real tool page from out/, so it measures what a visitor gets. Also prints the longest
// main-thread task (longtask) per run. Needs a Chromium that playwright-core finds, or QA_CHROMIUM.
import { createServer } from 'node:http';
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { makeSyntheticPhoto } from './synthetic-photo.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = join(root, 'out');
const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const dir = flag('--dir');
const targetKb = flag('--target');
const TEXT = 'Benchmark PDF 2026';
const MIME = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.wasm': 'application/wasm',
    '.svg': 'image/svg+xml',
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
        const file = await find(new URL(request.url, 'http://localhost').pathname);
        if (!file) return void response.writeHead(404).end('not found');
        response
            .writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' })
            .end(await readFile(file));
    });
    s.listen(0, () => done(s));
});
const origin = `http://localhost:${server.address().port}`;

/** One page, one 3000x2000 DCT image stretched over 600x400 pt, plus a line of real text. */
function buildPdf(jpeg) {
    const content = `q 600 0 0 400 0 0 cm /Im0 Do Q BT /F1 28 Tf 1 0 0 1 40 40 Tm (${TEXT}) Tj ET`;
    const chunks = [];
    const offsets = [];
    let length = 0;
    const push = (data) => {
        const buffer = typeof data === 'string' ? Buffer.from(data, 'latin1') : data;
        chunks.push(buffer);
        length += buffer.length;
    };
    const object = (n, body, stream) => {
        offsets[n] = length;
        push(`${n} 0 obj\n${body}\n`);
        if (stream) {
            push('stream\n');
            push(stream);
            push('\nendstream\n');
        }
        push('endobj\n');
    };
    push('%PDF-1.4\n');
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    object(
        3,
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 400] /Resources << /XObject << /Im0 5 0 R >> /Font << /F1 6 0 R >> >> /Contents 4 0 R >>',
    );
    object(4, `<< /Length ${content.length} >>`, content);
    object(
        5,
        `<< /Type /XObject /Subtype /Image /Width 3000 /Height 2000 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`,
        jpeg,
    );
    object(6, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const xref = length;
    push('xref\n0 7\n0000000000 65535 f \n');
    for (let n = 1; n <= 6; n++) push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
    push(`trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return Buffer.concat(chunks);
}

const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
async function hasText(bytes) {
    const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true, verbosity: 0 }).promise;
    let found = '';
    for (let n = 1; n <= doc.numPages; n++) {
        const content = await (await doc.getPage(n)).getTextContent();
        found += content.items.map((item) => item.str ?? '').join(' ');
    }
    await doc.destroy();
    return found.trim().length > 0 && (dir ? true : found.includes(TEXT));
}

const browser = await chromium.launch({ executablePath: process.env.QA_CHROMIUM || undefined });
const inputs = [];
if (dir) {
    for (const name of (await readdir(dir)).sort()) {
        if (/\.pdf$/i.test(name)) inputs.push({ name, bytes: await readFile(join(dir, name)) });
    }
} else {
    const helper = await browser.newPage();
    const jpeg = await helper.evaluate(async (source) => {
        const make = new Function(`return (${source})`)();
        return Array.from(new Uint8Array(await (await make()).arrayBuffer()));
    }, makeSyntheticPhoto.toString());
    await helper.close();
    inputs.push({ name: 'synthetic.pdf', bytes: buildPdf(Buffer.from(jpeg)) });
}

const runs = [
    { label: 'low', level: 'low' },
    { label: 'medium', level: 'medium' },
    { label: 'high', level: 'high' },
    { label: 'flatten (medium)', level: 'medium', flatten: true },
    ...(targetKb ? [{ label: `target ${targetKb} KB`, level: 'medium', target: targetKb }] : []),
];

const rows = [];
for (const input of inputs) {
    for (const run of runs) {
        const page = await browser.newPage();
        await page.addInitScript(() => {
            window.__blobs = [];
            window.__longest = 0;
            const original = URL.createObjectURL.bind(URL);
            URL.createObjectURL = (blob) => (window.__blobs.push(blob), original(blob));
            new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) window.__longest = Math.max(window.__longest, entry.duration);
            }).observe({ type: 'longtask', buffered: true });
        });
        await page.goto(`${origin}/tools/pdf-compressor`);
        await page.setInputFiles('input[type=file]', {
            name: input.name,
            mimeType: 'application/pdf',
            buffer: input.bytes,
        });
        await page.getByRole('button', { name: run.level, exact: true }).click();
        if (run.flatten) await page.locator('#pdf-flatten').click();
        if (run.target) {
            await page.locator('summary', { hasText: 'Advanced' }).click();
            await page.locator('#pdf-target').fill(String(Number(run.target) / 1024));
        }
        await page.evaluate(() => (window.__blobs.length = 0));
        const started = Date.now();
        await page.getByRole('button', { name: /^Compress PDF/ }).click();
        await page.waitForSelector('text=/Download compressed PDF|No smaller version found/', { timeout: 300000 });
        const ms = Date.now() - started;
        const out = await page.evaluate(async () => {
            const blob = window.__blobs.at(-1);
            return {
                bytes: blob ? Array.from(new Uint8Array(await blob.arrayBuffer())) : null,
                longest: Math.round(window.__longest),
            };
        });
        rows.push({
            file: input.name,
            run: run.label,
            in_kb: +(input.bytes.length / 1024).toFixed(1),
            out_kb: out.bytes ? +(out.bytes.length / 1024).toFixed(1) : 'none',
            ms,
            longest_task_ms: out.longest,
            text_selectable: out.bytes ? await hasText(Buffer.from(out.bytes)) : 'n/a',
        });
        await page.close();
    }
}
console.table(rows);
await browser.close();
server.close();
