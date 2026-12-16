const CACHE_NAME = 'xenkio-cache-v6';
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

// How long a page may take before a saved copy is shown instead.
const SLOW_NETWORK_MS = 4000;

// Page data has a cache-busting query (_rsc) that differs from visit to visit; the file does not.
async function savedCopy(request, url) {
    const anyQuery = request.mode === 'navigate' || url.searchParams.has('_rsc');
    return (
        (await caches.match(request)) ??
        (anyQuery ? await caches.match(request, { ignoreSearch: true }) : undefined)
    );
}

const STATIC_DESTINATIONS = ['style', 'script', 'image', 'font', 'worker'];

async function fetchAndStore(event, revalidate) {
    // 'no-cache' skips the browser's own copy, so a page or RSC payload never points at old chunks.
    const response = await fetch(event.request, revalidate ? { cache: 'no-cache' } : undefined);
    if (response.status === 200) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)));
    }
    return response;
}

// A bundled worker's URL ends in #params=... and the one script file serves every worker. The network
// answer goes through untouched, so each worker keeps its own params. The file is saved without the #.
// Offline, the saved script is served with its own address swapped for the requested one, because a
// worker reads its params from that address and a stored response has lost the #.
async function bundledWorkerResponse(event) {
    const base = event.request.url.split('#')[0];
    const cache = await caches.open(CACHE_NAME);
    try {
        const response = await fetch(event.request);
        if (response.status === 200) event.waitUntil(cache.put(base, response.clone()));
        return response;
    } catch (error) {
        const saved = await cache.match(base);
        if (!saved) throw error;
        const script = (await saved.text()).replace('new URL(location.href)', 'new URL(' + JSON.stringify(event.request.url) + ')');
        // The saved headers stay: a worker of a cross-origin isolated page is refused without them.
        const headers = new Headers(saved.headers);
        headers.set('Content-Type', 'text/javascript');
        headers.delete('Content-Length');
        headers.delete('Content-Encoding');
        return new Response(script, { headers });
    }
}

function isEngineHost(hostname) {
    return ENGINE_HOSTS.some((host) => hostname === host || hostname.endsWith('.' + host));
}

// A saved copy has no Content-Length, because the server compressed it on the way down, or keeps the
// compressed one. Model loaders size their buffer and progress from it and warn without it.
async function withLength(saved) {
    if (saved.headers.has('Content-Length') && !saved.headers.has('Content-Encoding')) return saved;
    const body = await saved.blob();
    const headers = new Headers(saved.headers);
    headers.delete('Content-Encoding');
    headers.set('Content-Length', String(body.size));
    return new Response(body, { status: saved.status, headers });
}

async function engineResponse(event) {
    const cache = await caches.open(ENGINE_CACHE);
    const hit = await cache.match(event.request, { ignoreVary: true });
    if (hit) return withLength(hit);
    const response = await fetch(event.request);
    if (response.ok) event.waitUntil(cache.put(event.request, response.clone()));
    return response;
}

// Next's link prefetch checks a page with HEAD before loading it. With no network the saved page
// answers, so the check does not fail.
async function headResponse(request) {
    try {
        return await fetch(request);
    } catch (error) {
        const saved = await caches.match(request.url, { ignoreSearch: true, ignoreVary: true });
        if (!saved) throw error;
        return new Response(null, { status: saved.status, headers: saved.headers });
    }
}

const STATIC_ASSETS = [
    '/',
    '/favicon.svg',
    '/manifest.webmanifest',
    '/offline.html',
    '/pdf.worker.min.mjs',
    // The lists the build writes of what each tool and engine loads, so pages can read them offline.
    '/offline-tools.json',
    '/offline-engines.json',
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
    // Weights of a removed model (non-commercial licence) that earlier visits saved.
    event.waitUntil(
        caches.open(ENGINE_CACHE).then(async (cache) => {
            const stale = (await cache.keys()).filter((request) => request.url.includes('/briaai/RMBG-1.4/'));
            await Promise.all(stale.map((request) => cache.delete(request)));
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) {
        // Engine and model downloads are cached; other third-party requests (speed test, lookups)
        // reach the network untouched. A request that asks for no caching (the status checker on a
        // user's URL) must see the live answer, so it is never served from or saved to the cache.
        const cacheable =
            event.request.method === 'GET' &&
            !event.request.headers.has('range') &&
            event.request.cache !== 'no-store';
        if (cacheable && isEngineHost(url.hostname)) {
            event.respondWith(engineResponse(event));
        }
        return;
    }

    // A download the person started writes its own copy, so nothing is stored here on the way.
    if (event.request.cache === 'no-store') return;

    // Short links and their API are live server answers (an edit must show at once), never cached.
    if (url.pathname.startsWith('/s/') || url.pathname.startsWith('/api/')) return;

    if (event.request.method === 'HEAD') {
        event.respondWith(headResponse(event.request));
        return;
    }

    if (event.request.method !== 'GET' || event.request.headers.has('range')) return;

    // Models this site serves itself are kept with the other engines, across app updates.
    if (url.pathname.startsWith('/models/')) {
        event.respondWith(engineResponse(event));
        return;
    }

    if (event.request.destination === 'worker' && event.request.url.includes('#')) {
        event.respondWith(bundledWorkerResponse(event));
        return;
    }

    // Static assets (Cache First, then Network). The engines under /vendor/ are too, so a downloaded one
    // is not fetched again each time it starts. Their folders are named by content (src/lib/engine-path.ts),
    // so a saved file is never from another version.
    if (STATIC_DESTINATIONS.includes(event.request.destination) || url.pathname.startsWith('/vendor/')) {
        event.respondWith(
            caches
                .match(event.request, { ignoreSearch: event.request.destination === 'worker' })
                .then((response) => response || fetchAndStore(event))
        );
        return;
    }

    // Pages and data (Network First): the newest version whenever the network answers. On a connection that
    // is up but stalled, a saved copy is shown after a few seconds while the fresh one still downloads.
    const network = fetchAndStore(event, true);
    event.waitUntil(network.catch(() => null));
    const stalled = new Promise((resolve) => {
        setTimeout(async () => {
            const saved = await savedCopy(event.request, url);
            if (saved) resolve(saved);
        }, SLOW_NETWORK_MS);
    });
    event.respondWith(
        Promise.race([network, stalled]).catch(async () => {
            const cached = await savedCopy(event.request, url);
            if (cached) return cached;
            if (event.request.mode === 'navigate') {
                // A page that was never saved: say so, rather than show the home page at the wrong address.
                const offline = await caches.match('/offline.html');
                if (offline) return offline;
            }
            return Response.error();
        })
    );
});
