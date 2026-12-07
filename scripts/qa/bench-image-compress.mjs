// Compression benchmark for the Image Compressor: bytes, milliseconds and PSNR per setting.
//
//   node scripts/qa/bench-image-compress.mjs                 synthetic 3000x2000 photo
//   node scripts/qa/bench-image-compress.mjs --dir <folder>  every .jpg/.jpeg/.png/.webp in a folder
//
// Measures the browser's canvas encoder, which is what the tool uses today (browser-image-compression
// makes one canvas.toBlob call at the chosen quality). Needs a Chromium that playwright-core finds,
// or QA_CHROMIUM.
import { readdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';

const dirFlag = process.argv.indexOf('--dir');
const dir = dirFlag > 0 ? process.argv[dirFlag + 1] : null;
const QUALITIES = [0.6, 0.75, 0.9];
const MAX_SIDE = 3840;

const inputs = [];
if (dir) {
    for (const name of (await readdir(dir)).sort()) {
        if (/\.(jpe?g|png|webp)$/i.test(name)) {
            const type = { '.png': 'image/png', '.webp': 'image/webp' }[extname(name).toLowerCase()] ?? 'image/jpeg';
            inputs.push({ name, type, bytes: (await readFile(join(dir, name))).toString('base64') });
        }
    }
}

const browser = await chromium.launch({ executablePath: process.env.QA_CHROMIUM || undefined });
const page = await browser.newPage();
await page.setContent('<canvas id="c"></canvas>');

const rows = await page.evaluate(
    async ({ inputs, qualities, maxSide }) => {
        // Deterministic synthetic photo: gradient, 260 translucent ellipses, +-14 luminance noise, text.
        async function synthetic() {
            const w = 3000;
            const h = 2000;
            const c = new OffscreenCanvas(w, h);
            const x = c.getContext('2d');
            const g = x.createLinearGradient(0, 0, w, h);
            g.addColorStop(0, '#2a5d8f');
            g.addColorStop(0.5, '#d9a066');
            g.addColorStop(1, '#3b2a4a');
            x.fillStyle = g;
            x.fillRect(0, 0, w, h);
            let s = 12345;
            const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
            for (let i = 0; i < 260; i++) {
                x.fillStyle = `rgba(${(rnd() * 255) | 0},${(rnd() * 255) | 0},${(rnd() * 255) | 0},${0.1 + rnd() * 0.3})`;
                x.beginPath();
                x.ellipse(rnd() * w, rnd() * h, 40 + rnd() * 260, 30 + rnd() * 200, rnd() * 3, 0, 7);
                x.fill();
            }
            const img = x.getImageData(0, 0, w, h);
            for (let i = 0; i < img.data.length; i += 4) {
                const n = ((rnd() * 29) | 0) - 14;
                img.data[i] += n;
                img.data[i + 1] += n;
                img.data[i + 2] += n;
            }
            x.putImageData(img, 0, 0);
            x.fillStyle = '#fff';
            x.font = '160px sans-serif';
            x.fillText('Benchmark 2026', 200, 1000);
            const blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.95 });
            return { name: 'synthetic-3000x2000', type: 'image/jpeg', blob };
        }

        const sources = [];
        if (inputs.length === 0) sources.push(await synthetic());
        for (const f of inputs) {
            const bin = Uint8Array.from(atob(f.bytes), (ch) => ch.charCodeAt(0));
            sources.push({ name: f.name, type: f.type, blob: new Blob([bin], { type: f.type }) });
        }

        const psnr = (a, b) => {
            let sum = 0;
            for (let i = 0; i < a.length; i += 4) {
                for (let k = 0; k < 3; k++) sum += (a[i + k] - b[i + k]) ** 2;
            }
            const mse = sum / ((a.length / 4) * 3);
            return mse === 0 ? Infinity : 10 * Math.log10(255 ** 2 / mse);
        };

        const out = [];
        for (const src of sources) {
            const bitmap = await createImageBitmap(src.blob);
            const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
            const w = Math.round(bitmap.width * scale);
            const h = Math.round(bitmap.height * scale);
            const canvas = new OffscreenCanvas(w, h);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(bitmap, 0, 0, w, h);
            const ref = ctx.getImageData(0, 0, w, h).data;
            for (const q of qualities) {
                const t0 = performance.now();
                const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: q });
                const ms = performance.now() - t0;
                const back = await createImageBitmap(blob);
                const c2 = new OffscreenCanvas(w, h);
                const x2 = c2.getContext('2d');
                x2.drawImage(back, 0, 0);
                out.push({
                    file: src.name,
                    input_kb: +(src.blob.size / 1024).toFixed(2),
                    quality: q,
                    out_kb: +(blob.size / 1024).toFixed(2),
                    ms: Math.round(ms),
                    psnr_db: +psnr(ref, x2.getImageData(0, 0, w, h).data).toFixed(2),
                });
            }
        }
        return out;
    },
    { inputs, qualities: QUALITIES, maxSide: MAX_SIDE },
);

console.table(rows);
await browser.close();
