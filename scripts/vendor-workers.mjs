// Copies the Tesseract worker (with its WebAssembly core) and FFmpeg's worker module from node_modules
// into public/vendor. Workers started from a CDN go through a blob, which the service worker cannot
// cache, so serving them from this site is what lets OCR and video tools work offline.
import { copyFileSync, mkdirSync } from 'node:fs';

const target = 'public/vendor/tesseract';
const files = [
    ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
    ...['tesseract-core-lstm', 'tesseract-core-simd-lstm', 'tesseract-core-relaxedsimd-lstm'].map((name) => [
        `node_modules/tesseract.js-core/${name}.wasm.js`,
        `${name}.wasm.js`,
    ]),
];

const ffmpegTarget = 'public/vendor/ffmpeg';
const ffmpegFiles = ['worker.js', 'const.js', 'errors.js'];

mkdirSync(target, { recursive: true });
for (const [from, name] of files) copyFileSync(from, `${target}/${name}`);
mkdirSync(ffmpegTarget, { recursive: true });
for (const name of ffmpegFiles) copyFileSync(`node_modules/@ffmpeg/ffmpeg/dist/esm/${name}`, `${ffmpegTarget}/${name}`);

const mozjpegTarget = 'public/vendor/mozjpeg';
const mozjpegSource = 'node_modules/@jsquash/jpeg';
mkdirSync(`${mozjpegTarget}/codec/enc`, { recursive: true });
for (const name of ['encode.js', 'meta.js', 'utils.js', 'codec/enc/mozjpeg_enc.js', 'codec/enc/mozjpeg_enc.wasm']) {
    copyFileSync(`${mozjpegSource}/${name}`, `${mozjpegTarget}/${name}`);
}
copyFileSync('scripts/vendor/mozjpeg-worker.js', `${mozjpegTarget}/worker.js`);

const mupdfTarget = 'public/vendor/mupdf';
mkdirSync(mupdfTarget, { recursive: true });
for (const name of ['mupdf.js', 'mupdf-wasm.js', 'mupdf-wasm.wasm']) {
    copyFileSync(`node_modules/mupdf/dist/${name}`, `${mupdfTarget}/${name}`);
}
for (const name of ['worker.mjs', 'redact-core.mjs']) {
    copyFileSync(`src/features/redact-pdf/worker/${name}`, `${mupdfTarget}/${name}`);
}
