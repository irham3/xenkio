// Offline QA against the production build in out/.
//
//   npm run build
//   npm run qa:offline            Speech to Text end to end, offline
//   npm run qa:offline -- --pages   reopen all tool pages offline without downloading models
//   npm run qa:offline -- --all     also check saved engines and OCR languages
//
// Needs a Chromium that playwright-core can find (npx playwright-core install chromium), or set
// QA_CHROMIUM to a browser binary. The test confirms the Fast Whisper download (about 101 MB)
// into a throwaway profile, so a run takes a few minutes and needs a connection for that part only.
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { goOffline } from './offline-ready.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = join(root, 'out');
const runAll = process.argv.includes('--all');
const pagesOnly = process.argv.includes('--pages');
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
async function serve() {
    const rules = (await readFile(join(outDir, '_headers'), 'utf8')).split(/^\//m).flatMap((block) => {
        const [path] = block.split('\n');
        const headers = [...block.matchAll(/^\s+(Cross-Origin-[\w-]+): ([^\s]+)/gm)];
        return headers.length ? [{ prefix: '/' + path.replace(/\*$/, ''), headers }] : [];
    });
    const server = createServer(async (request, response) => {
        const { pathname } = new URL(request.url, 'http://localhost');
        const file = await find(pathname).catch(() => null);
        if (!file) {
            response.writeHead(404).end('not found');
            return;
        }
        const headers = { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' };
        for (const rule of rules) {
            if (pathname.startsWith(rule.prefix)) for (const [, key, value] of rule.headers) headers[key] = value;
        }
        response.writeHead(200, headers).end(await readFile(file));
    });
    return new Promise((done) => server.listen(0, 'localhost', () => done(server)));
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

const MODEL_READY = 'Model saved, works offline';
const MODEL_TIMEOUT = 5 * 60_000;

async function speechToText(context, origin) {
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto(`${origin}/tools/speech-to-text`);
    const fast = page.getByRole('radio', { name: /^Fast/ });
    await fast.check();
    await download(page, 'Fast speech model');
    await page.getByText(MODEL_READY).waitFor({ timeout: MODEL_TIMEOUT });
    check('online: Fast loads after confirmation', true);
    const failedExternal = [];
    page.on('requestfailed', (request) => {
        if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== origin)
            failedExternal.push(request.url());
    });
    await goOffline(context, page);
    check('offline: Fast is selected', await fast.isChecked());
    const reachable = await page.evaluate(() =>
        fetch('/offline-tools.json', { cache: 'no-store' }).then(
            () => true,
            () => false,
        ),
    );
    check('offline: network is really off', !reachable);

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

    const text = page.getByRole('textbox', { name: 'Transcript' });
    const seen = await page.evaluate(
        () =>
            new Promise((resolve, reject) => {
                const values = new Set();
                const observer = new MutationObserver(() => {
                    const progress = document
                        .querySelector('[aria-label="Transcription progress"] div')
                        ?.getAttribute('style');
                    if (progress) values.add(progress);
                    if (document.querySelector('textarea[aria-label="Transcript"]')?.value) {
                        observer.disconnect();
                        clearTimeout(timeout);
                        resolve(values.size);
                    }
                });
                const timeout = setTimeout(() => {
                    observer.disconnect();
                    reject(new Error('Transcription timed out'));
                }, 300000);
                observer.observe(document.querySelector('main'), { attributes: true, childList: true, subtree: true });
            }),
    );
    const transcript = await text.inputValue();
    check('offline: transcription finishes', transcript.length > 0);
    check('offline: progress bar moves', seen >= 2, `${seen} distinct states`);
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
        // Capture two seconds of actual audio from Chromium's synthetic microphone.
        await page.waitForTimeout(2000);
        await page.getByRole('button', { name: 'Stop and transcribe' }).click();
        await page
            .getByRole('button', { name: 'Record from microphone', disabled: false })
            .waitFor({ timeout: 120000 });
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

async function download(page, name) {
    const action = page.getByRole('button', { name: 'Download: ' + name, exact: true });
    await action.click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: /^Download/ })
        .click();
    const failed = page.getByRole('button', { name: 'Try again: ' + name, exact: true });
    const ready = page.getByRole('button', { name: 'Remove: ' + name, exact: true });
    await ready.or(failed).first().waitFor({ timeout: MODEL_TIMEOUT });
    if (await failed.isVisible()) throw new Error('Download failed: ' + name);
}

async function everyTool(browser, origin) {
    const paths = (await readdir(join(outDir, 'tools')))
        .filter((file) => file.endsWith('.html'))
        .map((file) => '/tools/' + file.slice(0, -5));
    const total = paths.length;
    const failures = [];
    // Keep each offline switch local to one page. Separate contexts avoid racing another page's cache.
    await Promise.all(
        Array.from({ length: 4 }, async () => {
            const context = await browser.newContext();
            const page = await context.newPage();
            page.setDefaultTimeout(10000);
            while (paths.length) {
                const path = paths.shift();
                const errors = [];
                const onError = (error) => errors.push(error.message);
                page.on('pageerror', onError);
                try {
                    await page.goto(origin + path);
                    if (path === '/tools/markdown-editor') {
                        // The Markdown preview contains ordinary buttons outside React's hydration boundary.
                        await page.evaluate(() => navigator.serviceWorker.ready);
                        await page.locator('main textarea').waitFor();
                        await context.setOffline(true);
                        await page.reload();
                        await page.locator('main textarea').fill('# Offline heading');
                        await page.getByRole('heading', { name: 'Offline heading' }).waitFor();
                    } else await goOffline(context, page);
                    await page.locator('h1').first().waitFor();
                    if (errors.length) throw new Error(errors[0]);
                } catch (error) {
                    failures.push(path + ' (' + error.message.split('\n')[0] + ')');
                } finally {
                    page.off('pageerror', onError);
                    await context.setOffline(false);
                }
            }
            await context.close();
        }),
    );
    check(`offline: all ${total} tool pages open`, total > 0 && failures.length === 0, failures.join(', '));
}

const ENGINES = [
    'Face finder',
    'Video engine (FFmpeg)',
    'PDF to Word engine',
    'Document engine, light',
    'Hand tracking model',
    'Standard cutout model',
];
const OCR_LANGUAGES = [
    'Spanish',
    'French',
    'German',
    'Russian',
    'Arabic',
    'Hindi',
    'Chinese (Simplified)',
    'Japanese',
    'Korean',
];

/** Use the same opt-in rows as the tool pages. Reopening My desk offline forces a fresh cache inventory. */
async function savedEngines(browser, origin) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(origin + '/my-desk');
    const names = [...ENGINES, ...OCR_LANGUAGES.map((language) => language + ' reading')];
    const saved = [];
    for (const name of names) {
        try {
            await download(page, name);
            saved.push(name);
            console.log('Saved ' + name);
        } catch (error) {
            check('online: ' + name, false, error.message.split('\n')[0]);
        }
    }
    await goOffline(context, page);
    for (const name of saved) {
        const row = page.getByRole('listitem').filter({ has: page.getByText(name, { exact: true }) });
        const present = await row
            .getByText(/^Saved,/)
            .first()
            .waitFor({ timeout: 10000 })
            .then(
                () => true,
                () => false,
            );
        check('offline: ' + name + ' is saved', present);
    }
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
    const tests = [];
    if (!pagesOnly) tests.push(speechToText(context, origin));
    if (runAll || pagesOnly) tests.push(everyTool(browser, origin));
    if (runAll) tests.push(savedEngines(browser, origin));
    for (const result of await Promise.allSettled(tests)) {
        if (result.status === 'rejected') check('offline QA', false, result.reason.message);
    }
} finally {
    await browser.close();
    server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed === 0 && results.length > 0 ? 0 : 1);
