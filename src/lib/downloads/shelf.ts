import { unversioned } from '@/lib/engine-path';
import { LEGACY_OCR_PREFIX, legacyOcrData, removeLegacyOcrData } from './legacy';
import type { DownloadFile } from './catalog';
import type { Shelf } from './store';

// The names the service worker (public/sw.js) reads from.
export const APP_CACHE = 'xenkio-cache-v6';
export const ENGINE_CACHE = 'xenkio-engines-v1';
// Kept by transformers.js in earlier versions of the app.
const LEGACY_MODEL_CACHE = 'transformers-cache';

/** Where the service worker looks for this file: engines survive app updates, pages and code do not. */
function cacheFor(url: string): string {
    const { origin, pathname } = new URL(url, window.location.origin);
    return origin !== window.location.origin || pathname.startsWith('/models/') ? ENGINE_CACHE : APP_CACHE;
}

/** For each of `urls`, the saved addresses that hold another version of the same engine file. */
export function olderCopies(urls: string[], saved: string[], origin: string): Map<string, string[]> {
    const byFile = new Map<string, string[]>();
    for (const copy of saved) {
        if (!copy.startsWith(`${origin}/vendor/`) && !copy.startsWith(`${origin}/scripts/`)) continue;
        byFile.set(unversioned(copy), [...(byFile.get(unversioned(copy)) ?? []), copy]);
    }
    const found = new Map<string, string[]>();
    for (const url of urls) {
        const current = new URL(url, origin).href;
        const copies = byFile.get(unversioned(current))?.filter((copy) => copy !== current);
        if (copies?.length) found.set(url, copies);
    }
    return found;
}

async function unlistedCached(known: Set<string>): Promise<DownloadFile[]> {
    const found: DownloadFile[] = [];
    for (const name of [ENGINE_CACHE, LEGACY_MODEL_CACHE]) {
        if (!(await caches.has(name))) continue;
        const cache = await caches.open(name);
        for (const request of await cache.keys()) {
            if (known.has(request.url)) continue;
            const response = await cache.match(request, { ignoreVary: true });
            if (!response) continue;
            const bytes = Number(response.headers.get('content-length')) || (await response.blob()).size;
            found.push({ url: request.url, bytes });
        }
    }
    return found;
}

const cacheShelf: Shelf = {
    // Every cache: transformers.js keeps its own copy of the models it has run.
    has: async (url) => Boolean(await caches.match(url, { ignoreVary: true })),
    put: async (url, response) => (await caches.open(cacheFor(url))).put(url, response),
    delete: async (url) => {
        if (url.startsWith(LEGACY_OCR_PREFIX)) return removeLegacyOcrData();
        for (const name of await caches.keys()) await (await caches.open(name)).delete(url, { ignoreVary: true });
    },
    older: async (urls) => {
        const saved: string[] = [];
        for (const name of await caches.keys()) {
            for (const request of await (await caches.open(name)).keys()) saved.push(request.url);
        }
        return olderCopies(urls, saved, window.location.origin);
    },
    unlisted: async (known) => {
        const absolute = new Set(known.map((url) => new URL(url, window.location.origin).href));
        return [...(await unlistedCached(absolute)), ...(await legacyOcrData())];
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
        // Nothing outlives the page, so nothing can be from an earlier version.
        older: async () => new Map(),
        unlisted: async () => [],
    };
}

export const browserShelf = (): Shelf => (typeof caches === 'undefined' ? memoryShelf() : cacheShelf);
