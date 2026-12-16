import type { Env } from '../_lib/env';
import { clientIp, errorResponse, isSameOrigin, json, readJsonObject } from '../_lib/http';
import { edgeCounterStore, takeSlot } from '../_lib/rate-limit';
import { followRedirects } from '../_lib/redirects';

export const CHECKS_PER_WINDOW = 60;

/** Follows a public URL's redirect chain for the status checker. Returns headers only, never a body. */
export async function onRequestPost({ request }: { request: Request; env: Env }): Promise<Response> {
    if (!isSameOrigin(request)) return errorResponse(403, 'Cross-site requests are not allowed.');

    const body = await readJsonObject(request);
    if (!body) return errorResponse(413, 'Send a small JSON body.');
    if (typeof body.url !== 'string') return errorResponse(400, 'Send a url.');

    let target: URL;
    try {
        target = new URL(body.url);
    } catch {
        return errorResponse(422, 'That is not a valid URL.');
    }
    target.hash = '';

    if (!(await takeSlot(edgeCounterStore(), 'c', clientIp(request), CHECKS_PER_WINDOW))) {
        return errorResponse(429, 'Too many checks from this connection. Try again in an hour.');
    }

    const chain = await followRedirects(target);
    if (chain.hops.length === 0) return errorResponse(422, chain.error ?? 'The URL could not be checked.');
    return json(chain);
}
