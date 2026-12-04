const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The service worker only runs in production builds, on https or localhost. */
export function serviceWorkerEnabled(): boolean {
    return (
        process.env.NODE_ENV === 'production' &&
        'serviceWorker' in navigator &&
        (window.location.protocol === 'https:' || window.location.hostname === 'localhost')
    );
}

/**
 * Resolves once the service worker controls this page. Engines and models downloaded before
 * that point (and by workers started before it) skip the offline cache, so loaders wait here.
 * Never rejects and waits at most a few seconds.
 */
export async function whenCachingReady(): Promise<void> {
    if (!serviceWorkerEnabled()) return;
    const sw = navigator.serviceWorker;
    await Promise.race([sw.ready, delay(5000)]);
    if (sw.controller) return;
    await Promise.race([
        new Promise<void>((resolve) => sw.addEventListener('controllerchange', () => resolve(), { once: true })),
        delay(1000),
    ]);
}
