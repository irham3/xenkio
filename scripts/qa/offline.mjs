// Offline QA against the production build in out/.
//
//   npm run build
//   npm run qa:offline            Speech to Text end to end, offline
//   npm run qa:offline -- --all   also every tool page, offline
//
// Needs a Chromium that playwright-core can find (npx playwright-core install chromium), or set
// QA_CHROMIUM to a browser binary. The first online visit downloads the Whisper model (about 250 MB)
// into a throwaway profile, so a run takes a few minutes and needs a connection for that part only.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = join(root, 'out');
const runAll = process.argv.includes('--all');
const results = [];

function check(name, ok, detail = '') {
    results.push(ok);
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`);
}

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
    '.woff': 'font/woff',
    '.ttf': 'font/ttf',
};

async function find(pathname) {
    const base = join(outDir, normalize(decodeURIComponent(pathname)));
    if (!base.startsWith(outDir)) return null;
    for (const candidate of [base, `${base}.html`, join(base, 'index.html')]) {
        if ((await stat(candidate).catch(() => null))?.isFile()) return candidate;
    }
    return null;
}

/** Serves out/ the way the host does, including the headers some tools need. */
function serve() {
    const server = createServer(async (request, response) => {
        const { pathname } = new URL(request.url, 'http://localhost');
        const file = await find(pathname);
        if (!file) {
            response.writeHead(404).end('not found');
            return;
        }
        const headers = { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' };
        if (pathname.startsWith('/tools/video-compressor')) {
            headers['Cross-Origin-Embedder-Policy'] = 'require-corp';
            headers['Cross-Origin-Opener-Policy'] = 'same-origin';
        }
        response.writeHead(200, headers).end(await readFile(file));
    });
    return new Promise((done) => server.listen(0, () => done(server)));
}

/** A WAV of `seconds` made by repeating the speech fixture, to exercise the one-minute segments. */
async function longWav(seconds) {
    const source = await readFile(join(root, 'scripts/qa/fixtures/speech-en.wav'));
    const header = source.subarray(0, source.indexOf('data') + 8);
    const pcm = source.subarray(header.length);
    const bytesPerSecond = 16000 * 2;
    const copies = Math.ceil((seconds * bytesPerSecond) / pcm.length);
    const data = Buffer.concat(Array.from({ length: copies }, () => pcm));
    const out = Buffer.concat([header, data]);
    out.writeUInt32LE(out.length - 8, 4);
    out.writeUInt32LE(data.length, header.length - 4);
    return out;
}

function toolPaths() {
    return readFile(join(root, 'src/data/tools.ts'), 'utf8').then((source) => {
        const live = source
            .split('\n')
            .filter((line) => !line.trim().startsWith('//'))
            .join('\n');
        return [...live.matchAll(/href: '(\/tools\/[^']+)'/g)].map((m) => m[1]);
    });
}

const MODEL_READY = 'Model saved, works offline';
const MODEL_TIMEOUT = 5 * 60_000;

async function speechToText(context, origin) {
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    // Online: opening the tool downloads the model and the engine straight away.
    await page.goto(`${origin}/tools/speech-to-text`);
    await page
        .getByText(MODEL_READY)
        .waitFor({ timeout: MODEL_TIMEOUT })
        .then(
            () => check('online: model downloads on load', true),
            () => check('online: model downloads on load', false, 'model never became ready'),
        );
    if (!(await page.getByText(MODEL_READY).isVisible())) return;

    // Offline: reload must bring the page and the model back from the saved copies alone.
    await context.setOffline(true);
    const reachable = await page.evaluate(() =>
        fetch('https://example.com/', { mode: 'no-cors' }).then(
            () => true,
            () => false,
        ),
    );
    check('offline: network is really off', !reachable);

    const failedExternal = [];
    page.on('requestfailed', (request) => {
        if (!request.url().startsWith(origin)) failedExternal.push(request.url());
    });
    const reopened = await page.reload().then(
        () => true,
        (error) => {
            check('offline: page reloads from the saved copy', false, error.message.split('\n')[0]);
            return false;
        },
    );
    if (!reopened) return;
    check('offline: page opens', await page.getByRole('heading', { name: 'Speech to Text', exact: true }).isVisible());
    await page
        .getByText(MODEL_READY)
        .waitFor({ timeout: 2 * 60_000 })
        .then(
            () => check('offline: model loads from the saved copy', true),
            () => check('offline: model loads from the saved copy', false, 'model did not load without a connection'),
        );
    if (!(await page.getByText(MODEL_READY).isVisible())) return;

    await page.getByRole('combobox', { name: 'Spoken language' }).click();
    await page.getByRole('option', { name: 'English (US)' }).click();
    await page.setInputFiles('input[type=file]', {
        name: 'long.wav',
        mimeType: 'audio/wav',
        buffer: await longWav(130),
    });

    // Progress must move while the three segments run.
    const bar = page.getByLabel('Transcription progress');
    const seen = new Set();
    const text = page.getByRole('textbox', { name: 'Transcript' });
    const deadline = Date.now() + 5 * 60_000;
    while (Date.now() < deadline && !(await text.inputValue())) {
        // The bar can vanish between the two calls when the last segment finishes.
        const style = await bar
            .locator('div')
            .first()
            .getAttribute('style', { timeout: 500 })
            .catch(() => null);
        if (style) seen.add(style);
        await page.waitForTimeout(200);
    }
    const transcript = await text.inputValue();
    check('offline: transcription finishes', transcript.length > 0);
    check('offline: progress bar moves', seen.size >= 2, `${seen.size} distinct states`);
    check('offline: speech is recognised', /transcription/i.test(transcript), transcript.slice(0, 60));

    for (const format of ['VTT', 'SRT']) {
        const [download] = await Promise.all([
            page.waitForEvent('download'),
            page.getByRole('button', { name: format, exact: true }).click(),
        ]);
        const body = await readFile(await download.path(), 'utf8');
        const stamps = [...body.matchAll(/(\d\d):(\d\d):(\d\d)[.,](\d{3}) --> (\d\d):(\d\d):(\d\d)[.,](\d{3})/g)].map(
            (m) => [+m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000, +m[5] * 3600 + +m[6] * 60 + +m[7] + +m[8] / 1000],
        );
        const ordered = stamps.every(([start, end], i) => end >= start && (i === 0 || start >= stamps[i - 1][0]));
        check(
            `offline: ${format} export is valid`,
            stamps.length >= 6 && ordered && (format === 'SRT' || body.startsWith('WEBVTT')),
            `${stamps.length} cues`,
        );
        check(
            `offline: ${format} timestamps cover the whole file`,
            stamps.length > 0 && stamps.at(-1)[1] > 120,
            `last cue ends at ${stamps.at(-1)?.[1]?.toFixed(1)} s`,
        );
    }

    // The microphone path must also work with no connection (a fake device stands in for the microphone).
    check('no cloud dictation mode is offered', (await page.getByText('Live dictation').count()) === 0);
    await page.getByRole('button', { name: 'Record from microphone' }).click();
    const recording = await page
        .getByRole('button', { name: 'Stop and transcribe' })
        .waitFor({ timeout: 10_000 })
        .then(
            () => true,
            () => false,
        );
    check('offline: microphone recording starts', recording);
    if (recording) {
        await page.waitForTimeout(2000);
        await page.getByRole('button', { name: 'Stop and transcribe' }).click();
        await page.getByRole('button', { name: 'Record from microphone' }).waitFor({ state: 'visible' });
        await page
            .waitForFunction(() => !document.querySelector('[role=status]'), null, { timeout: 2 * 60_000 })
            .catch(() => undefined);
        const failure = await page
            .getByText(/Transcription failed|Could not start the microphone|Microphone access is blocked/)
            .count();
        check('offline: microphone recording is transcribed without error', failure === 0);
    }

    check('offline: no request went to the network', failedExternal.length === 0, failedExternal[0] ?? '');
    check('no uncaught page errors', pageErrors.length === 0, pageErrors[0] ?? '');
    await page.close();
    await context.setOffline(false);
}

/** The lighter Fast model is a choice the page remembers; it must download on selection and work offline. */
async function speechToTextFast(context, origin) {
    const page = await context.newPage();
    await page.goto(`${origin}/tools/speech-to-text`);
    await page.getByText(MODEL_READY).waitFor({ timeout: MODEL_TIMEOUT });
    await page.getByRole('radio', { name: /Fast/ }).check();
    await page
        .getByText(MODEL_READY)
        .waitFor({ state: 'hidden', timeout: 10_000 })
        .catch(() => undefined);
    await page
        .getByText(MODEL_READY)
        .waitFor({ timeout: MODEL_TIMEOUT })
        .then(
            () => check('online: choosing Fast downloads its model', true),
            () => check('online: choosing Fast downloads its model', false, 'model never became ready'),
        );
    await context.setOffline(true);
    await page.reload().catch(() => undefined);
    await page
        .getByText(MODEL_READY)
        .waitFor({ timeout: 2 * 60_000 })
        .then(
            async () =>
                check(
                    'offline: the Fast choice is remembered and loads offline',
                    await page.getByRole('radio', { name: /Fast/ }).isChecked(),
                ),
            () =>
                check(
                    'offline: the Fast choice is remembered and loads offline',
                    false,
                    'model did not load without a connection',
                ),
        );
    await page.close();
    await context.setOffline(false);
}

async function everyTool(context, origin) {
    const paths = await toolPaths();
    const page = await context.newPage();
    const visit = async (path) => {
        const errors = [];
        const onError = (error) => errors.push(error.message);
        page.on('pageerror', onError);
        const response = await page
            .goto(origin + path, { waitUntil: 'load' })
            .catch((error) => ({ failure: error.message }));
        await page.waitForTimeout(1500);
        const heading = await page
            .locator('h1')
            .first()
            .isVisible()
            .catch(() => false);
        page.off('pageerror', onError);
        return {
            ok: Boolean(response?.ok?.()) && heading && errors.length === 0,
            detail: response?.failure ?? errors[0] ?? (heading ? '' : 'no heading'),
        };
    };

    for (const path of paths) await visit(path); // online: saves every page for offline use
    await context.setOffline(true);
    const failures = [];
    for (const path of paths) {
        const { ok, detail } = await visit(path);
        if (!ok) failures.push(`${path} (${detail})`);
    }
    check(`offline: all ${paths.length} tool pages open`, failures.length === 0, failures.join(', '));
    await context.setOffline(false);
    await page.close();
}

// Tools whose engine or model must be fetched when the page opens, with no click, so it is saved for offline use.
const ENGINE_TOOLS = [
    ['/tools/face-anonymizer', 'Face Anonymizer'],
    ['/tools/video-to-gif', 'Video to GIF'],
    ['/tools/pdf-to-word', 'PDF to Word'],
    ['/tools/doc-to-md', 'Document to Markdown'],
    ['/tools/pdf-reader', 'PDF Reader'],
    ['/tools/background-remover', 'Remove Background'],
];
const ENGINE_HOSTS = [
    'cdn.jsdelivr.net',
    'unpkg.com',
    'huggingface.co',
    'hf.co',
    'pypi.org',
    'files.pythonhosted.org',
    'tessdata.projectnaptha.com',
    'tfhub.dev',
    'www.kaggle.com',
    'storage.googleapis.com',
];
const isEngineUrl = (url) => ENGINE_HOSTS.some((host) => new URL(url).hostname.endsWith(host));
const engineKeys = (page) =>
    page.evaluate(async () =>
        (await caches.keys()).length === 0
            ? []
            : (
                  await Promise.all(
                      (await caches.keys()).map(async (name) =>
                          (await (await caches.open(name)).keys()).map((r) => r.url),
                      ),
                  )
              ).flat(),
    );

/** Waits until the saved engine files stop growing (nothing new for `quiet` ms). */
async function settled(page, quiet = 20_000, max = 4 * 60_000) {
    const start = Date.now();
    let last = -1;
    let lastChange = Date.now();
    while (Date.now() - start < max) {
        const count = (await engineKeys(page)).filter(isEngineUrl).length;
        if (count !== last) {
            last = count;
            lastChange = Date.now();
        }
        if (last > 0 && Date.now() - lastChange > quiet) break;
        await page.waitForTimeout(1000);
    }
    return last;
}

async function engineTool(browser, origin, [path, name]) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(origin + path);
    const saved = await settled(page);
    check(`online: ${name} saves its engine on load`, saved > 0, `${saved} files`);
    if (saved > 0) {
        await context.setOffline(true);
        const failed = [];
        page.on('requestfailed', (request) => {
            if (isEngineUrl(request.url())) failed.push(request.url());
        });
        const reopened = await page.reload().then(
            () => true,
            () => false,
        );
        await page.waitForTimeout(15_000);
        check(
            `offline: ${name} loads its engine from the saved copy`,
            reopened && failed.length === 0 && errors.length === 0,
            failed[0] ?? errors[0] ?? '',
        );
    }
    await context.close();
}

/** The offline pack's extra OCR languages must be saved, so a non-default document language works offline. */
async function ocrLanguages(browser, origin) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${origin}/tools`);
    await page.getByRole('button', { name: 'Save for offline use' }).click();
    const row = page.locator('li', { hasText: 'for the other document languages' });
    await row
        .getByText(/· Saved$/)
        .waitFor({ timeout: 10 * 60_000 })
        .then(
            () => check('online: pack saves the other OCR languages', true),
            async () =>
                check(
                    'online: pack saves the other OCR languages',
                    false,
                    (await row.innerText()).replace(/\s+/g, ' '),
                ),
        );
    const urls = (await engineKeys(page)).filter((url) => url.includes('tessdata') || url.includes('traineddata'));
    const missing = ['spa', 'fra', 'deu', 'rus', 'ara', 'hin', 'chi_sim', 'jpn', 'kor'].filter(
        (code) => !urls.some((url) => url.includes(`/${code}`) || url.includes(`${code}.traineddata`)),
    );
    check(
        'offline: every OCR language file is in the saved copy',
        urls.length > 0 && missing.length === 0,
        missing.join(', ') || `${urls.length} files`,
    );
    await context.close();
}

const server = await serve();
// The app only registers its service worker on https or the host name localhost, not 127.0.0.1.
const origin = `http://localhost:${server.address().port}`;
const browser = await chromium.launch({
    executablePath: process.env.QA_CHROMIUM || undefined,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
});
try {
    const context = await browser.newContext({ permissions: ['microphone'] });
    await speechToText(context, origin);
    await speechToTextFast(context, origin);
    if (runAll) await everyTool(context, origin);
    if (runAll) {
        for (const tool of ENGINE_TOOLS) await engineTool(browser, origin, tool);
        await ocrLanguages(browser, origin);
    }
} finally {
    await browser.close();
    server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed === 0 && results.length > 0 ? 0 : 1);
