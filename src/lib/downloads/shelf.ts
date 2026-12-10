import type { Shelf } from './store';

// The names the service worker (public/sw.js) reads from.
export const APP_CACHE = 'xenkio-cache-v6';
export const ENGINE_CACHE = 'xenkio-engines-v1';

/** Where the service worker looks for this file: engines survive app updates, pages and code do not. */
function cacheFor(url: string): string {
    const { origin, pathname } = new URL(url, window.location.origin);
    return origin !== window.location.origin || pathname.startsWith('/models/') ? ENGINE_CACHE : APP_CACHE;
}

const cacheShelf: Shelf = {
    // Every cache: transformers.js keeps its own copy of the models it has run.
    has: async (url) => Boolean(await caches.match(url, { ignoreVary: true })),
    put: async (url, response) => (await caches.open(cacheFor(url))).put(url, response),
    delete: async (url) => {
        for (const name of await caches.keys()) await (await caches.open(name)).delete(url, { ignoreVary: true });
    },
};

/** Without the Cache API nothing can be kept; this remembers what was asked for until the page is closed. */
function memoryShelf(): Shelf {
    const kept = new Set<string>();
    return {
        has: async (url) => kept.has(url),
        put: async (url, response) => {
            await response.arrayBuffer();
            kept.add(url);
        },
        delete: async (url) => {
            kept.delete(url);
        },
    };
}

export const browserShelf = (): Shelf => (typeof caches === 'undefined' ? memoryShelf() : cacheShelf);
