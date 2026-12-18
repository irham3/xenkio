// Copies workers and WebAssembly engines from node_modules into public/vendor: Tesseract (OCR), FFmpeg,
// MozJPEG, AVIF, JPEG XL, pdf.js fonts and DuckDB. Workers started from a CDN go through a blob, which the service worker cannot
// cache, so serving them from this site is what lets these tools work offline.
// Each engine lands in public/vendor/<engine>/<hash of its contents>/, so a changed engine gets a new address
// and a saved copy of the old one is never used by new code (see src/lib/engine-path.ts).
import { createHash } from 'node:crypto';
import {
    copyFileSync,
    cpSync,
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    renameSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

// Filled first, then moved under public/vendor once each folder's hash is known.
const stage = 'node_modules/.cache/vendor';
rmSync(stage, { recursive: true, force: true });

const target = `${stage}/tesseract`;
const files = [
    ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
    // The small LSTM-only core for most languages and the full one for the few that need it, each for
    // the browser's level of SIMD support.
    ...['', '-simd', '-relaxedsimd']
        .flatMap((simd) => [`tesseract-core${simd}-lstm`, `tesseract-core${simd}`])
        .map((name) => [`node_modules/tesseract.js-core/${name}.wasm.js`, `${name}.wasm.js`]),
];

const ffmpegTarget = `${stage}/ffmpeg`;
const ffmpegFiles = ['worker.js', 'const.js', 'errors.js'];

mkdirSync(target, { recursive: true });
for (const [from, name] of files) copyFileSync(from, `${target}/${name}`);
mkdirSync(ffmpegTarget, { recursive: true });
for (const name of ffmpegFiles) copyFileSync(`node_modules/@ffmpeg/ffmpeg/dist/esm/${name}`, `${ffmpegTarget}/${name}`);

const mozjpegTarget = `${stage}/mozjpeg`;
const mozjpegSource = 'node_modules/@jsquash/jpeg';
mkdirSync(`${mozjpegTarget}/codec/enc`, { recursive: true });
for (const name of ['encode.js', 'meta.js', 'utils.js', 'codec/enc/mozjpeg_enc.js', 'codec/enc/mozjpeg_enc.wasm']) {
    copyFileSync(`${mozjpegSource}/${name}`, `${mozjpegTarget}/${name}`);
}
copyFileSync('scripts/vendor/mozjpeg-worker.js', `${mozjpegTarget}/worker.js`);

for (const format of ['avif', 'jxl']) {
    const folder = `${stage}/${format}`;
    const source = `node_modules/@jsquash/${format}`;
    mkdirSync(folder, { recursive: true });
    for (const name of [`enc/${format}_enc`, `dec/${format}_dec`]) {
        for (const extension of ['js', 'wasm']) {
            const file = `${name}.${extension}`;
            copyFileSync(`${source}/codec/${file}`, `${folder}/${file.slice(4)}`);
        }
    }
    copyFileSync(`${source}/meta.js`, `${folder}/meta.js`);
    copyFileSync('scripts/vendor/codec-worker.js', `${folder}/worker.js`);
}

const gifskiTarget = `${stage}/gifski`;
mkdirSync(gifskiTarget, { recursive: true });
for (const name of ['gifski_wasm.js', 'gifski_wasm_bg.wasm']) {
    copyFileSync(`node_modules/gifski-wasm/pkg/${name}`, `${gifskiTarget}/${name}`);
}
copyFileSync('scripts/vendor/gifski-worker.js', `${gifskiTarget}/worker.js`);

const sqliteTarget = `${stage}/sqlite`;
mkdirSync(sqliteTarget, { recursive: true });
for (const name of ['sql-wasm.js', 'sql-wasm.wasm']) {
    copyFileSync(`node_modules/sql.js/dist/${name}`, `${sqliteTarget}/${name}`);
}
copyFileSync('scripts/vendor/sqlite-worker.js', `${sqliteTarget}/worker.js`);
copyFileSync('src/features/sqlite-viewer/worker/sqlite-core.js', `${sqliteTarget}/sqlite-core.js`);

const vtracerTarget = `${stage}/vtracer`;
mkdirSync(vtracerTarget, { recursive: true });
for (const name of ['vtracer_wasm.js', 'vtracer_wasm_bg.wasm']) {
    copyFileSync(`node_modules/@visioncortex/vtracer/pkg/${name}`, `${vtracerTarget}/${name}`);
}
copyFileSync('scripts/vendor/vtracer-worker.js', `${vtracerTarget}/worker.js`);

const cvFontTarget = `${stage}/cv-fonts`;
mkdirSync(cvFontTarget, { recursive: true });
for (const [family, file] of [
    ['gabarito', 'Gabarito'],
    ['source-serif-4', 'SourceSerif4'],
]) {
    for (const weight of ['400Regular', '700Bold']) {
        const name = `${file}_${weight}.ttf`;
        copyFileSync(`node_modules/@expo-google-fonts/${family}/${weight}/${name}`, `${cvFontTarget}/${name}`);
    }
    copyFileSync(`node_modules/@expo-google-fonts/${family}/LICENSE_FONT`, `${cvFontTarget}/LICENSE-${family}.txt`);
}

const fontTarget = `${stage}/font`;
mkdirSync(fontTarget, { recursive: true });
copyFileSync('node_modules/harfbuzzjs/dist/harfbuzz-subset.wasm', `${fontTarget}/harfbuzz-subset.wasm`);
copyFileSync('node_modules/wawoff2/build/compress_binding.js', `${fontTarget}/woff2.js`);
copyFileSync('scripts/vendor/font-worker.js', `${fontTarget}/worker.js`);
copyFileSync('src/features/font-subsetter/worker/font-core.js', `${fontTarget}/font-core.js`);
const archiveTarget = `${stage}/libarchive`;
mkdirSync(archiveTarget, { recursive: true });
copyFileSync('node_modules/archive-wasm/src/wasm/libarchive.mjs', `${archiveTarget}/libarchive.js`);
copyFileSync('node_modules/archive-wasm/src/wasm/libarchive.wasm', `${archiveTarget}/libarchive.wasm`);
copyFileSync('node_modules/jszip/dist/jszip.min.js', `${archiveTarget}/jszip.min.js`);
copyFileSync('scripts/vendor/archive-worker.js', `${archiveTarget}/worker.js`);
copyFileSync('src/features/archive-extractor/worker/archive-core.js', `${archiveTarget}/archive-core.js`);

// LibreOffice for Office to PDF: only the scripts. The engine itself is loaded from jsDelivr (see engine.ts).
const officeTarget = `${stage}/libreoffice`;
mkdirSync(officeTarget, { recursive: true });
for (const name of ['browser.worker.global.js', 'soffice.js', 'soffice.worker.js']) {
    copyFileSync(`node_modules/@bentopdf/libreoffice-wasm/assets/${name}`, `${officeTarget}/${name}`);
}
const officeVersion = JSON.parse(readFileSync('node_modules/@bentopdf/libreoffice-wasm/package.json', 'utf8')).version;
// engine.ts pins the version it fetches and what the two large files must hash to.
const officeEngine = readFileSync('src/features/office-to-pdf/lib/engine.ts', 'utf8');
const officePins = [`libreoffice-wasm@${officeVersion}/`].concat(
    ['soffice.wasm.gz', 'soffice.data.gz'].map((name) =>
        createHash('sha256')
            .update(readFileSync(`node_modules/@bentopdf/libreoffice-wasm/assets/${name}`))
            .digest('hex'),
    ),
);
if (!officePins.every((pin) => officeEngine.includes(pin))) {
    throw new Error(`Update ENGINE_BASE and ENGINE_HASHES in office-to-pdf/lib/engine.ts for ${officeVersion}.`);
}

cpSync('node_modules/pdfjs-dist/standard_fonts', `${stage}/pdfjs/standard_fonts`, { recursive: true });

const mupdfTarget = `${stage}/mupdf`;
mkdirSync(mupdfTarget, { recursive: true });
for (const name of ['mupdf.js', 'mupdf-wasm.js', 'mupdf-wasm.wasm']) {
    copyFileSync(`node_modules/mupdf/dist/${name}`, `${mupdfTarget}/${name}`);
}
for (const name of ['worker.mjs', 'redact-core.mjs']) {
    copyFileSync(`src/features/redact-pdf/worker/${name}`, `${mupdfTarget}/${name}`);
}

// MediaPipe vision runtime for the face tools (face landmarks).
const faceMeshTarget = `${stage}/mediapipe-vision`;
mkdirSync(faceMeshTarget, { recursive: true });
for (const name of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
    copyFileSync(`node_modules/@mediapipe/tasks-vision/wasm/${name}`, `${faceMeshTarget}/${name}`);
}

// DuckDB-WASM for the CSV editor. The engine is 34 MB, over the 25 MiB file limit of Cloudflare Pages,
// so it is stored gzipped (7.6 MB) and unpacked in the browser. Its parquet, json and excel extensions
// are not in the npm package; they are fetched once from DuckDB's extension site, checked against the
// hashes below, and cached in node_modules/.cache so the page never loads code from another host.
const duckdbTarget = `${stage}/duckdb`;
const duckdbSource = 'node_modules/@duckdb/duckdb-wasm/dist';
const DUCKDB_PACKAGE = '1.32.0';
const DUCKDB_ENGINE = 'v1.4.3';
const DUCKDB_EXTENSIONS = {
    parquet: '22765c8f7dc741cda2b571a66ac7bb355295d7d69a6c37e5315b265672984f55',
    json: 'b997276c8e15cc3ebdeda340d73d15dc1c4f4755ad281280451cb0a2f79302e9',
    excel: 'b2262171df7c810b0cddb2c86e6bbc320526e2ccba1c1395320cccbd488ccc50',
};

const installed = JSON.parse(readFileSync('node_modules/@duckdb/duckdb-wasm/package.json', 'utf8')).version;
if (installed !== DUCKDB_PACKAGE) {
    throw new Error(
        `@duckdb/duckdb-wasm is ${installed}, but scripts/vendor-workers.mjs pins ${DUCKDB_PACKAGE}. ` +
            'Update DUCKDB_PACKAGE, DUCKDB_ENGINE and the extension hashes together.',
    );
}

mkdirSync(duckdbTarget, { recursive: true });
copyFileSync(`${duckdbSource}/duckdb-browser-eh.worker.js`, `${duckdbTarget}/duckdb-browser-eh.worker.js`);
const engineFrom = `${duckdbSource}/duckdb-eh.wasm`;
const engineCache = 'node_modules/.cache/duckdb-eh.wasm.gz';
if (!existsSync(engineCache) || statSync(engineCache).mtimeMs < statSync(engineFrom).mtimeMs) {
    writeFileSync(engineCache, gzipSync(readFileSync(engineFrom), { level: 9 }));
}
copyFileSync(engineCache, `${duckdbTarget}/duckdb-eh.wasm.gz`);

const extensionDir = `${duckdbTarget}/ext/${DUCKDB_ENGINE}/wasm_eh`;
const extensionCache = `node_modules/.cache/duckdb-ext/${DUCKDB_ENGINE}`;
mkdirSync(extensionDir, { recursive: true });
mkdirSync(extensionCache, { recursive: true });
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const missing = [];
for (const [name, hash] of Object.entries(DUCKDB_EXTENSIONS)) {
    const file = `${name}.duckdb_extension.wasm`;
    const cached = `${extensionCache}/${file}`;
    if (!existsSync(cached) || sha256(readFileSync(cached)) !== hash) {
        try {
            const url = `https://extensions.duckdb.org/${DUCKDB_ENGINE}/wasm_eh/${file}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error(`${url} answered ${response.status}`);
            const bytes = Buffer.from(await response.arrayBuffer());
            if (sha256(bytes) !== hash) throw new Error(`${file} does not match its pinned SHA-256`);
            writeFileSync(cached, bytes);
        } catch (error) {
            missing.push(`${name}: ${error.message}`);
            continue;
        }
    }
    copyFileSync(cached, `${extensionDir}/${file}`);
}
if (missing.length > 0) {
    const message = `DuckDB extensions not vendored (Parquet, JSON or Excel files will not open):\n  ${missing.join('\n  ')}`;
    // A dev server may start offline; a production build must ship every extension.
    if (process.env.npm_lifecycle_event === 'predev') console.warn(message);
    else throw new Error(message);
}

/** Names and contents of every file, gzipped ones unpacked: another zlib must not look like another engine. */
function folderHash(folder) {
    const hash = createHash('sha256');
    const files = readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name));
    for (const file of files.sort()) {
        const bytes = readFileSync(file);
        hash.update(relative(folder, file)).update(file.endsWith('.gz') ? gunzipSync(bytes) : bytes);
    }
    return hash.digest('hex').slice(0, 8);
}

rmSync('public/vendor', { recursive: true, force: true });
for (const engine of readdirSync(stage)) {
    mkdirSync(`public/vendor/${engine}`, { recursive: true });
    renameSync(`${stage}/${engine}`, `public/vendor/${engine}/${folderHash(`${stage}/${engine}`)}`);
}

// Each engine's licence text, beside its hash folder so the address stays the same and the hash does not change.
const LICENCES = {
    avif: [['node_modules/@jsquash/avif/LICENSE', 'LICENSE-jsquash.txt']],
    jxl: [['node_modules/@jsquash/jxl/LICENSE', 'LICENSE-jsquash.txt']],
    mozjpeg: [
        ['node_modules/@jsquash/jpeg/LICENSE', 'LICENSE-jsquash.txt'],
        ['node_modules/@jsquash/jpeg/codec/LICENSE.codec.md', 'LICENSE-mozjpeg.txt'],
    ],
    gifski: [['node_modules/gifski-wasm/LICENSE', 'LICENSE-gifski.txt']],
    sqlite: [['node_modules/sql.js/LICENSE', 'LICENSE-sqljs.txt']],
    vtracer: [['scripts/vendor/LICENSE-vtracer.txt', 'LICENSE-vtracer.txt']],

    font: [
        ['node_modules/harfbuzzjs/LICENSE', 'LICENSE-harfbuzzjs.txt'],
        ['node_modules/wawoff2/LICENSE', 'LICENSE-woff2.txt'],
    ],
    mupdf: [['node_modules/mupdf/LICENSE', 'LICENSE-mupdf.txt']],
    'mediapipe-vision': [['node_modules/@mediapipe/tasks-vision/LICENSE', 'LICENSE-mediapipe.txt']],
    tesseract: [
        ['node_modules/tesseract.js/LICENSE.md', 'LICENSE-tesseract.js.txt'],
        ['node_modules/tesseract.js-core/LICENSE', 'LICENSE-tesseract-core.txt'],
    ],
    duckdb: [['node_modules/apache-arrow/NOTICE.txt', 'NOTICE-apache-arrow.txt']],
    pdfjs: [['node_modules/pdfjs-dist/LICENSE', 'LICENSE-pdfjs.txt']],
    ffmpeg: [],
};
for (const [engine, files] of Object.entries(LICENCES)) {
    for (const [from, name] of files) copyFileSync(from, `public/vendor/${engine}/${name}`);
    const committed = `scripts/vendor/licenses/${engine}`;
    if (existsSync(committed)) cpSync(committed, `public/vendor/${engine}`, { recursive: true });
}
