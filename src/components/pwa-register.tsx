'use client';

import { useEffect } from 'react';
import { serviceWorkerEnabled, whenCachingReady } from '@/lib/service-worker';

/** On a first visit the page and its files loaded before the worker took over, so load them again to save them. */
async function saveCurrentPage() {
    await whenCachingReady();
    const urls = new Set([window.location.href, ...performance.getEntriesByType('resource').map((entry) => entry.name)]);
    const sameOrigin = [...urls].filter((url) => url.startsWith(window.location.origin));
    await Promise.allSettled(sameOrigin.map((url) => fetch(url)));
}

export function PwaRegister() {
    useEffect(() => {
        if (!serviceWorkerEnabled()) return;
        const firstVisit = !navigator.serviceWorker.controller;
        navigator.serviceWorker
            .register('/sw.js')
            .then(() => (firstVisit ? saveCurrentPage() : undefined))
            .catch((error) => {
                console.error('Service Worker registration failed:', error);
            });
    }, []);

    return null;
}
