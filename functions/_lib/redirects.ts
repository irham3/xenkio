import { targetProblem } from './public-host';

export const MAX_REDIRECTS = 10;
const HOP_TIMEOUT_MS = 8_000;
const TOTAL_TIMEOUT_MS = 20_000;
const MAX_HEADERS = 60;
const MAX_HEADER_LENGTH = 1_000;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const USER_AGENT = 'Xenkio-StatusChecker/1.0 (+https://xenkio.com/tools/http-status-checker)';

export interface Hop {
    url: string;
    status: number;
    /** The absolute URL this response redirects to, or null when the chain ends here. */
    location: string | null;
    duration: number;
    headers: [string, string][];
}

export interface Chain {
    hops: Hop[];
    /** Why the chain stopped early; null when it reached a response that is not a redirect. */
    error: string | null;
}

function nextLocation(response: Response, from: URL): URL | null {
    const header = response.headers.get('Location');
    if (!header || !REDIRECT_STATUSES.has(response.status)) return null;
    try {
        const next = new URL(header, from);
        next.hash = '';
        return next;
    } catch {
        return null;
    }
}

/** Requests one URL without following its redirect. The body is never read. */
async function requestHop(url: URL, signal: AbortSignal): Promise<Hop> {
    const startedAt = Date.now();
    const response = await fetch(url, {
        redirect: 'manual',
        headers: { Accept: 'text/html,*/*', 'User-Agent': USER_AGENT },
        signal: AbortSignal.any([signal, AbortSignal.timeout(HOP_TIMEOUT_MS)]),
    });
    const duration = Date.now() - startedAt;
    await response.body?.cancel();
    return {
        url: url.href,
        status: response.status,
        location: nextLocation(response, url)?.href ?? null,
        duration,
        headers: Array.from(response.headers)
            .slice(0, MAX_HEADERS)
            .map(([name, value]) => [name, value.slice(0, MAX_HEADER_LENGTH)]),
    };
}

/** Follows the chain by hand, checking every destination before it is contacted. */
export async function followRedirects(start: URL): Promise<Chain> {
    const signal = AbortSignal.timeout(TOTAL_TIMEOUT_MS);
    const hops: Hop[] = [];
    const visited = new Set<string>();
    let url = start;

    try {
        for (;;) {
            const problem = await targetProblem(url, signal);
            if (problem) return { hops, error: problem };

            const hop = await requestHop(url, signal);
            hops.push(hop);
            visited.add(url.href);
            if (!hop.location) return { hops, error: null };
            if (visited.has(hop.location))
                return { hops, error: 'Redirect loop: the chain returns to an earlier URL.' };
            if (hops.length > MAX_REDIRECTS) return { hops, error: `Stopped after ${MAX_REDIRECTS} redirects.` };
            url = new URL(hop.location);
        }
    } catch (error) {
        const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
        return {
            hops,
            error: timedOut ? 'The site did not answer in time.' : `Could not connect to ${url.host}.`,
        };
    }
}
