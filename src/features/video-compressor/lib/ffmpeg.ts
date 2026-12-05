import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import { whenCachingReady } from '@/lib/service-worker';

export { fetchFile } from '@ffmpeg/util';
export type { FFmpeg };

// Single-thread core: needs no SharedArrayBuffer, so no COOP/COEP headers.
const CORE_VERSION = '0.12.9';
const CDNS = ['https://cdn.jsdelivr.net/npm', 'https://unpkg.com'];
const LOAD_TIMEOUT_MS = 60_000;

interface EngineURLs {
    coreURL: string;
    wasmURL: string;
    classWorkerURL: string;
}

let engineURLs: EngineURLs | null = null;
let instance: Promise<FFmpeg> | null = null;
let ready = false;

async function fetchEngine(cdn: string): Promise<EngineURLs> {
    const coreBase = `${cdn}/@ffmpeg/core@${CORE_VERSION}/dist/esm`;
    const [coreURL, wasmURL] = await Promise.all([
        toBlobURL(`${coreBase}/ffmpeg-core.js`, 'text/javascript'),
        toBlobURL(`${coreBase}/ffmpeg-core.wasm`, 'application/wasm'),
    ]);
    // The bundled worker breaks because the bundler rewrites its dynamic import(coreURL), so the worker
    // is the package's own unbundled ESM file, copied to /vendor/ffmpeg by scripts/vendor-workers.mjs. It is
    // served from this site (not a blob) so the service worker can cache it for offline use.
    const classWorkerURL = `${window.location.origin}/vendor/ffmpeg/worker.js`;
    return { coreURL, wasmURL, classWorkerURL };
}

export function isFFmpegLoaded(): boolean {
    return ready;
}

/** Lazily creates and loads the shared engine. */
export function getFFmpeg(): Promise<FFmpeg> {
    if (instance) return instance;
    const loading = loadEngine();
    instance = loading;
    loading.then(
        () => {
            if (instance === loading) ready = true;
        },
        () => {
            if (instance === loading) instance = null;
        },
    );
    return loading;
}

/** Tries each CDN until one loads; the blob URLs are kept for fresh instances after terminate(). */
async function loadEngine(): Promise<FFmpeg> {
    await whenCachingReady();
    if (engineURLs) {
        const cached = engineURLs;
        engineURLs = null;
        const ffmpeg = await startEngine(cached);
        engineURLs = cached;
        return ffmpeg;
    }
    let lastError: unknown;
    for (const cdn of CDNS) {
        try {
            const urls = await fetchEngine(cdn);
            const ffmpeg = await startEngine(urls);
            engineURLs = urls;
            return ffmpeg;
        } catch (err) {
            lastError = err;
        }
    }
    throw lastError instanceof Error ? lastError : new Error('Failed to load the video engine');
}

async function startEngine(urls: EngineURLs): Promise<FFmpeg> {
    const ffmpeg = new FFmpeg();
    try {
        // A worker that fails to start never answers, so bound the wait
        await ffmpeg.load(urls, { signal: AbortSignal.timeout(LOAD_TIMEOUT_MS) });
        return ffmpeg;
    } catch (err) {
        ffmpeg.terminate();
        throw err;
    }
}

/** Kills the running engine (rejecting its pending calls); the next getFFmpeg() starts a fresh one. */
export function terminateFFmpeg(): void {
    const current = instance;
    instance = null;
    ready = false;
    current?.then(
        (ffmpeg) => ffmpeg.terminate(),
        () => undefined,
    );
}

/** Runs one command, reporting its 0..1 progress ratio. Throws when ffmpeg exits non-zero. */
export async function runFFmpeg(ffmpeg: FFmpeg, args: string[], onProgress: (ratio: number) => void): Promise<void> {
    const listener = ({ progress }: { progress: number }) => onProgress(progress);
    ffmpeg.on('progress', listener);
    try {
        const code = await ffmpeg.exec(args);
        if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`);
    } finally {
        ffmpeg.off('progress', listener);
    }
}

/** Removes files from the engine FS, ignoring ones that are missing or an engine that was terminated. */
export async function deleteFiles(ffmpeg: FFmpeg, names: string[]): Promise<void> {
    await Promise.all(names.map((name) => ffmpeg.deleteFile(name).catch(() => undefined)));
}
