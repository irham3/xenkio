const CACHE_NAME = 'xenkio-cache-v4';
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
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    // Third-party requests (speed test, lookups) must reach the network untouched.
    if (new URL(event.request.url).origin !== self.location.origin) return;

    // Navigation requests (HTML)
    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request)
                .catch(() => {
                    return caches.match(event.request)
                        .then((response) => {
                            if (response) return response;
                            return caches.match('/'); // Fallback to home/offline
                        });
                })
        );
        return;
    }

    // Static assets (Cache First, then Network). Workers are left out: every bundled worker
    // shares one URL that differs only after the #, which the cache ignores.
    if (
        event.request.destination === 'style' ||
        event.request.destination === 'script' ||
        event.request.destination === 'image'
    ) {
        event.respondWith(
            caches.match(event.request).then((response) => {
                return response || fetch(event.request).then((networkResponse) => {
                    if (!networkResponse.ok) return networkResponse;
                    return caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, networkResponse.clone());
                        return networkResponse;
                    });
                });
            })
        );
        return;
    }

    // Default: Network First
    event.respondWith(
        fetch(event.request).catch(() => caches.match(event.request))
    );
});
