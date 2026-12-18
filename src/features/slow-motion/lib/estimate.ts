/** Nothing is promised before this much of the range is done: the first frames include the model starting up. */
const WARM_UP_SHARE = 0.04;
const WARM_UP_MS = 3000;

/** Milliseconds left, from how far along the range is and how long the work has taken, or null while unsure. */
export function remainingMs(fraction: number, elapsedMs: number) {
    if (fraction < WARM_UP_SHARE || elapsedMs < WARM_UP_MS || fraction >= 1) return null;
    return (elapsedMs * (1 - fraction)) / fraction;
}

/** A rounded, hedged phrase for a wait: "about 2 min", "under a minute". */
export function formatRemaining(ms: number) {
    const seconds = Math.round(ms / 1000);
    if (seconds < 45) return 'under a minute';
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `about ${Math.max(1, minutes)} min`;
    const hours = Math.floor(minutes / 60);
    return `about ${hours} h ${minutes % 60} min`;
}
