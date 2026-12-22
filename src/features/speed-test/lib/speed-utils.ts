/** Cloudflare Speed Test endpoints: CORS-enabled, no API key required */
const CF_BASE = 'https://speed.cloudflare.com';
const REQUEST_TIMEOUT_MS = 10_000;
const PHASE_DURATION_MS = 10_000;
const WARMUP_MS = 2_000;
const MIN_WINDOW_MS = 500;
const PROGRESS_INTERVAL_MS = 200;
/** __down rejects 100,000,000 bytes and above. */
const DOWNLOAD_REQUEST_BYTES = 25_000_000;
const UPLOAD_MIN_REQUEST_BYTES = 128_000;
const UPLOAD_MAX_REQUEST_BYTES = 8_000_000;
const UPLOAD_TARGET_REQUEST_MS = 750;
const DOWNLOAD_STREAMS = 4;
const UPLOAD_STREAMS = 3;

/** Per-phase transfer limits, so a fast connection does not burn unbounded data. */
export const DOWNLOAD_CAP_BYTES = 250_000_000;
export const UPLOAD_CAP_BYTES = 100_000_000;

type ProgressHandler = (pct: number, currentMbps: number) => void;
type Transfer = (stop: AbortSignal, onBytes: (bytes: number) => void) => Promise<void>;

export function bytesToMbps(bytes: number, elapsedMs: number): number {
    return elapsedMs > 0 ? (bytes * 8) / (elapsedMs / 1000) / 1_000_000 : 0;
}

export function median(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** Mean difference between consecutive latency samples */
export function calculateJitter(latencies: number[]): number {
    if (latencies.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < latencies.length; i++) {
        total += Math.abs(latencies[i] - latencies[i - 1]);
    }
    return total / (latencies.length - 1);
}

function cacheBustedUrl(path: string): string {
    return `${CF_BASE}${path}${path.includes('?') ? '&' : '?'}nocache=${crypto.randomUUID()}`;
}

function httpError(label: string, status: number): Error {
    if (status === 429) {
        return new Error('speed.cloudflare.com is rate limiting you. Wait a few minutes before testing again.');
    }
    return new Error(`${label} failed with HTTP ${status}`);
}

/** One latency sample: request-to-first-byte time minus the server processing time Cloudflare reports. */
async function measurePing(signal: AbortSignal): Promise<number> {
    const url = cacheBustedUrl('/__down?bytes=0');
    const start = performance.now();
    const res = await fetch(url, {
        cache: 'no-store',
        signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
    });
    const elapsed = performance.now() - start;
    if (!res.ok) throw httpError('Latency check', res.status);
    await res.arrayBuffer();

    const entry = performance.getEntriesByName(url).at(-1);
    const roundTrip =
        entry instanceof PerformanceResourceTiming && entry.requestStart > 0
            ? entry.responseStart - entry.requestStart
            : elapsed;
    const serverTime = Number(/cfSpeedWorker;dur=([\d.]+)/.exec(res.headers.get('server-timing') ?? '')?.[1] ?? 0);
    return serverTime < roundTrip ? roundTrip - serverTime : roundTrip;
}

/** Median latency and jitter over N samples; the first request only warms up the connection. */
export async function measurePingStats(
    signal: AbortSignal,
    onProgress: (done: number, total: number, latestMs: number) => void,
    samples = 10,
): Promise<{ ping: number; jitter: number }> {
    await measurePing(signal);
    const latencies: number[] = [];

    for (let i = 0; i < samples; i++) {
        const ms = await measurePing(signal);
        latencies.push(ms);
        onProgress(i + 1, samples, ms);
    }

    return { ping: Math.round(median(latencies)), jitter: Math.round(calculateJitter(latencies)) };
}

/**
 * Runs parallel transfers until the time or data limit and returns Mbps.
 * Bytes moved during the warm-up (connection ramp-up) are excluded.
 */
async function measureThroughput(
    streams: number,
    capBytes: number,
    transfer: Transfer,
    signal: AbortSignal,
    onProgress: ProgressHandler,
): Promise<number> {
    const phase = new AbortController();
    const stop = AbortSignal.any([signal, phase.signal]);
    const start = performance.now();
    let lastByte = start;
    let total = 0;
    let lastReport = start;
    let warm: { bytes: number; time: number } | null = null;

    const speedAt = (time: number) =>
        warm && time - warm.time >= MIN_WINDOW_MS
            ? bytesToMbps(total - warm.bytes, time - warm.time)
            : bytesToMbps(total, time - start);

    const onBytes = (bytes: number) => {
        if (stop.aborted) return;
        total += bytes;
        const now = performance.now();
        lastByte = now;
        if (!warm && (now - start >= WARMUP_MS || total >= capBytes / 4)) {
            warm = { bytes: total, time: now };
        }
        if (now - lastReport >= PROGRESS_INTERVAL_MS) {
            lastReport = now;
            const fraction = Math.max((now - start) / PHASE_DURATION_MS, total / capBytes);
            onProgress(Math.min(fraction * 100, 99), speedAt(now));
        }
        if (total >= capBytes) phase.abort();
    };

    const timer = setTimeout(() => phase.abort(), PHASE_DURATION_MS);

    try {
        await Promise.all(
            Array.from({ length: streams }, async () => {
                while (!stop.aborted) await transfer(stop, onBytes);
            }),
        );
    } catch (error) {
        // Reaching a limit aborts the requests in flight; anything else is a real failure.
        if (!phase.signal.aborted) {
            phase.abort();
            throw error;
        }
    } finally {
        clearTimeout(timer);
    }

    signal.throwIfAborted();
    if (total === 0) throw new Error('No data was transferred. Check your connection and try again.');
    // Timed to the last counted byte: an upload still in flight at the limit may not be counted yet.
    return Math.round(speedAt(lastByte) * 100) / 100;
}

const downloadOnce: Transfer = async (stop, onBytes) => {
    const res = await fetch(cacheBustedUrl(`/__down?bytes=${DOWNLOAD_REQUEST_BYTES}`), {
        cache: 'no-store',
        signal: stop,
    });
    if (!res.ok) throw httpError('Download test', res.status);
    if (!res.body) throw new Error('This browser cannot stream the download test.');
    const reader = res.body.getReader();
    for (;;) {
        const { done, value } = await reader.read();
        if (done) return;
        onBytes(value.byteLength);
    }
};

/** XMLHttpRequest because fetch reports no upload progress. */
function uploadRequest(payload: Blob, stop: AbortSignal, onBytes: (bytes: number) => void): Promise<void> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const abort = () => xhr.abort();
        let sent = 0;
        const count = (loaded: number) => {
            onBytes(loaded - sent);
            sent = loaded;
        };

        xhr.upload.onprogress = (event) => count(event.loaded);
        xhr.onload = () => {
            if (xhr.status < 200 || xhr.status >= 300) {
                reject(httpError('Upload test', xhr.status));
                return;
            }
            count(payload.size);
            resolve();
        };
        xhr.onerror = () => reject(new TypeError('Upload request failed'));
        xhr.onabort = () => reject(new DOMException('The operation was aborted.', 'AbortError'));
        xhr.onloadend = () => stop.removeEventListener('abort', abort);

        stop.addEventListener('abort', abort, { once: true });
        xhr.open('POST', cacheBustedUrl('/__up'));
        xhr.send(payload);
    });
}

/**
 * Starts small and grows the request size on fast links. A service worker can hide upload
 * progress, so even a slow connection has to complete whole requests within the time limit.
 */
function adaptiveUpload(payload: Blob): Transfer {
    let size = UPLOAD_MIN_REQUEST_BYTES;
    return async (stop, onBytes) => {
        const start = performance.now();
        await uploadRequest(payload.slice(0, size), stop, onBytes);
        if (performance.now() - start < UPLOAD_TARGET_REQUEST_MS) {
            size = Math.min(size * 2, payload.size);
        }
    };
}

/** Random bytes, so nothing along the path can compress them */
function generatePayload(bytes: number): Blob {
    const buffer = new Uint8Array(bytes);
    // getRandomValues fills at most 65,536 bytes per call
    for (let offset = 0; offset < bytes; offset += 65_536) {
        crypto.getRandomValues(buffer.subarray(offset, offset + 65_536));
    }
    return new Blob([buffer]);
}

export function measureDownloadSpeed(signal: AbortSignal, onProgress: ProgressHandler): Promise<number> {
    return measureThroughput(DOWNLOAD_STREAMS, DOWNLOAD_CAP_BYTES, downloadOnce, signal, onProgress);
}

export function measureUploadSpeed(signal: AbortSignal, onProgress: ProgressHandler): Promise<number> {
    const transfer = adaptiveUpload(generatePayload(UPLOAD_MAX_REQUEST_BYTES));
    return measureThroughput(UPLOAD_STREAMS, UPLOAD_CAP_BYTES, transfer, signal, onProgress);
}

/** Human-readable Mbps label */
export function formatSpeed(mbps: number | null): string {
    if (mbps === null) return 'Not yet';
    if (mbps >= 1000) return `${(mbps / 1000).toFixed(2)} Gbps`;
    if (mbps >= 100) return `${Math.round(mbps)} Mbps`;
    return `${mbps.toFixed(1)} Mbps`;
}

/** Rating badge for a given speed in Mbps */
export function getSpeedRating(mbps: number | null): {
    label: string;
    color: string;
    bgColor: string;
} {
    if (mbps === null) return { label: '—', color: 'text-gray-600', bgColor: 'bg-gray-100' };
    if (mbps >= 500) return { label: 'Excellent', color: 'text-success-600', bgColor: 'bg-success-50' };
    if (mbps >= 100) return { label: 'Very good', color: 'text-success-600', bgColor: 'bg-success-50' };
    if (mbps >= 25) return { label: 'Good', color: 'text-brand', bgColor: 'bg-primary-50' };
    if (mbps >= 10) return { label: 'Fair', color: 'text-accent-600', bgColor: 'bg-accent-50' };
    return { label: 'Slow', color: 'text-error-600', bgColor: 'bg-error-50' };
}

/** Rating badge for jitter in ms */
export function getJitterRating(ms: number | null): {
    label: string;
    color: string;
    bgColor: string;
} {
    if (ms === null) return { label: '—', color: 'text-gray-600', bgColor: 'bg-gray-100' };
    if (ms < 10) return { label: 'Stable', color: 'text-success-600', bgColor: 'bg-success-50' };
    if (ms < 30) return { label: 'Moderate', color: 'text-accent-600', bgColor: 'bg-accent-50' };
    return { label: 'Unstable', color: 'text-error-600', bgColor: 'bg-error-50' };
}

/** Rating badge for ping in ms */
export function getPingRating(ms: number | null): {
    label: string;
    color: string;
    bgColor: string;
} {
    if (ms === null) return { label: '—', color: 'text-gray-600', bgColor: 'bg-gray-100' };
    if (ms < 20) return { label: 'Excellent', color: 'text-success-600', bgColor: 'bg-success-50' };
    if (ms < 50) return { label: 'Good', color: 'text-success-600', bgColor: 'bg-success-50' };
    if (ms < 100) return { label: 'Fair', color: 'text-accent-600', bgColor: 'bg-accent-50' };
    return { label: 'High', color: 'text-error-600', bgColor: 'bg-error-50' };
}
