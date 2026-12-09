import { aliasFromPath } from './alias';
import type { KVNamespaceLike, LinkRecord } from './env';
import { isBlockedHost } from './blocklist';

const KEY_PREFIX = 'l:';

export function linkKey(alias: string): string {
    return `${KEY_PREFIX}${alias}`;
}

export async function readLink(kv: KVNamespaceLike, alias: string): Promise<LinkRecord | null> {
    const raw = await kv.get(linkKey(alias));
    if (!raw) return null;
    try {
        const parsed: unknown = JSON.parse(raw);
        if (
            typeof parsed === 'object' &&
            parsed !== null &&
            typeof (parsed as LinkRecord).url === 'string' &&
            typeof (parsed as LinkRecord).tokenHash === 'string'
        ) {
            return parsed as LinkRecord;
        }
    } catch {
        // A damaged record is treated as missing.
    }
    return null;
}

export function writeLink(kv: KVNamespaceLike, alias: string, record: LinkRecord): Promise<void> {
    return kv.put(linkKey(alias), JSON.stringify(record));
}

export function shortUrlFor(request: Request, alias: string): string {
    return `${new URL(request.url).origin}/s/${encodeURIComponent(alias)}`;
}

/** Why a destination must be refused beyond the format rules, or null when it is fine. */
export function destinationProblem(destination: string, request: Request): string | null {
    const target = new URL(destination);
    const here = new URL(request.url);
    if (target.host === here.host && target.pathname.startsWith('/s/')) {
        return 'A short link cannot point to another short link on this site.';
    }
    if (isBlockedHost(target.hostname)) return 'This destination is not allowed.';
    return null;
}

export function aliasFromRequest(request: Request, prefix: string): string | null {
    return aliasFromPath(new URL(request.url).pathname, prefix);
}
