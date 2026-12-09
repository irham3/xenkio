import type { KVNamespaceLike } from './env';

const WINDOW_SECONDS = 3600;
export const CREATES_PER_WINDOW = 20;

/** Counts one create for this address in the current hour; false once the hour's limit is used up. */
export async function takeCreateSlot(kv: KVNamespaceLike, ip: string): Promise<boolean> {
    const bucket = Math.floor(Date.now() / (WINDOW_SECONDS * 1000));
    const key = `r:${ip}:${bucket}`;
    const used = Number((await kv.get(key)) ?? '0');
    if (used >= CREATES_PER_WINDOW) return false;
    await kv.put(key, String(used + 1), { expirationTtl: WINDOW_SECONDS });
    return true;
}
