'use client';

import { useEffect } from 'react';
import { serviceWorkerEnabled, whenCachingReady } from '@/lib/service-worker';

/** On a first visit the page and its files loaded before the worker took over, so load them again to save them. */
async function saveCurrentPage() {
    await whenCachingReady();
    const urls = new Set([
        window.location.href,
        ...performance.getEntriesByType('resource').map((entry) => entry.name),
    ]);
    const sameOrigin = [...urls].filter((url) => url.startsWith(window.location.origin));
    await Promise.allSettled(sameOrigin.map((url) => fetch(url)));
}

/** A tool loads some code only when used (workers, engines); save all of it on the first visit so the first use also works offline. */
async function saveToolCode() {
    await whenCachingReady();
    const tool = window.location.pathname.replace(/\/$/, '');
    // Offline there is nothing to fetch the code from.
    if (!tool.startsWith('/tools/') || !navigator.onLine) return;
    const response = await fetch('/offline-tools.json');
    const lists: unknown = response.ok ? await response.json() : {};
    const urls: unknown = (lists as Record<string, unknown>)[tool];
    if (!Array.isArray(urls)) return;
    for (const url of urls.map(String)) {
        if (!(await caches.match(url))) await fetch(url).catch(() => undefined);
    }
}

export function PwaRegister() {
    useEffect(() => {
        if (!serviceWorkerEnabled()) return;
        const firstVisit = !navigator.serviceWorker.controller;
        navigator.serviceWorker
            .register('/sw.js')
            .then(() => (firstVisit ? saveCurrentPage() : undefined))
            .then(() => saveToolCode())
            .catch((error) => {
                console.error('Service Worker registration failed:', error);
            });
    }, []);

    return null;
}
