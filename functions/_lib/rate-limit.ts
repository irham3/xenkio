import type { KVNamespaceLike } from './env';

const WINDOW_SECONDS = 3600;
export const CREATES_PER_WINDOW = 20;

type CounterStore = Pick<KVNamespaceLike, 'get' | 'put'>;

/** Counts one use for this address in the current hour; false once the hour's limit is used up. */
export async function takeSlot(store: CounterStore, scope: string, ip: string, limit: number): Promise<boolean> {
    const bucket = Math.floor(Date.now() / (WINDOW_SECONDS * 1000));
    const key = `${scope}:${ip}:${bucket}`;
    const used = Number((await store.get(key)) ?? '0');
    if (used >= limit) return false;
    await store.put(key, String(used + 1), { expirationTtl: WINDOW_SECONDS });
    return true;
}

export function takeCreateSlot(kv: CounterStore, ip: string): Promise<boolean> {
    return takeSlot(kv, 'r', ip, CREATES_PER_WINDOW);
}

/**
 * Counters in the data center's HTTP cache. Unlike KV it has no daily write quota, so a busy tool cannot
 * use up the writes link creation needs; the price is that each data center counts on its own.
 */
export function edgeCounterStore(): CounterStore {
    const cache = (caches as unknown as { default: Cache }).default;
    const request = (key: string) => new Request(`https://rate-limit.invalid/${encodeURIComponent(key)}`);
    return {
        async get(key) {
            return (await cache.match(request(key)))?.text() ?? null;
        },
        async put(key, value, options) {
            const maxAge = options?.expirationTtl ?? WINDOW_SECONDS;
            await cache.put(request(key), new Response(value, { headers: { 'Cache-Control': `max-age=${maxAge}` } }));
        },
    };
}
