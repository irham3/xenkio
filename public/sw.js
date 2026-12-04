const CACHE_NAME = 'xenkio-cache-v5';
// Engines (wasm, workers) and model weights served by third-party hosts. They are saved the first
// time a tool loads them, so the tool keeps working with no connection. Kept across app updates.
const ENGINE_CACHE = 'xenkio-engines-v1';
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

const STATIC_DESTINATIONS = ['style', 'script', 'image', 'font', 'worker'];

async function fetchAndStore(event) {
    const response = await fetch(event.request);
    if (response.status === 200) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)));
    }
    return response;
}

function isEngineHost(hostname) {
    return ENGINE_HOSTS.some((host) => hostname === host || hostname.endsWith('.' + host));
}

async function engineResponse(event) {
    const cache = await caches.open(ENGINE_CACHE);
    const hit = await cache.match(event.request, { ignoreVary: true });
    if (hit) return hit;
    const response = await fetch(event.request);
    if (response.ok) event.waitUntil(cache.put(event.request, response.clone()));
    return response;
}
const STATIC_ASSETS = [
    '/',
    '/favicon.svg',
    '/manifest.webmanifest',
    '/offline.html',
    '/pdf.worker.min.mjs',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return Promise.all(
                STATIC_ASSETS.map((asset) => cache.add(asset).catch(() => null))
            );
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    // Only old page caches go; model caches (engines, transformers.js) stay.
                    if (cacheName.startsWith('xenkio-cache-') && cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) {
        // Engine and model downloads are cached; other third-party requests (speed test, lookups)
        // reach the network untouched.
        if (event.request.method === 'GET' && !event.request.headers.has('range') && isEngineHost(url.hostname)) {
            event.respondWith(engineResponse(event));
        }
        return;
    }

    if (event.request.method !== 'GET' || event.request.headers.has('range')) return;

    // Static assets (Cache First, then Network). Workers are safe to cache: every bundled worker
    // starts from the same script and only the part after the # tells it which chunks to load.
    if (STATIC_DESTINATIONS.includes(event.request.destination)) {
        event.respondWith(
            caches.match(event.request).then((response) => response || fetchAndStore(event))
        );
        return;
    }

    // Pages and data (Network First): fresh when online, the last visited copy when not.
    event.respondWith(
        fetchAndStore(event).catch(async () => {
            const cached = await caches.match(event.request, { ignoreSearch: event.request.mode === 'navigate' });
            if (cached) return cached;
            if (event.request.mode === 'navigate') {
                const home = await caches.match('/'); // Fallback to home/offline
                if (home) return home;
            }
            return Response.error();
        })
    );
});
