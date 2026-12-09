import { validateDestination } from '../../_lib/alias';
import type { FunctionContext } from '../../_lib/env';
import { errorResponse, isSameOrigin, json, missingSetup, readJsonObject } from '../../_lib/http';
import { aliasFromRequest, destinationProblem, linkKey, readLink, writeLink } from '../../_lib/links';
import { bearerToken, hashToken, safeEqual } from '../../_lib/token';

// Same answer for a wrong key and a missing link, so aliases cannot be probed.
const FORBIDDEN = () => errorResponse(403, 'The edit key does not match this link.');

/** Returns the alias when the request carries the right edit key for an existing link. */
async function authorise({ request, env }: FunctionContext): Promise<string | Response> {
    const unavailable = missingSetup(env, false);
    if (unavailable) return unavailable;
    if (!isSameOrigin(request)) return errorResponse(403, 'Cross-site requests are not allowed.');
    const alias = aliasFromRequest(request, '/api/links/');
    const token = bearerToken(request);
    if (alias === null || token === null) return FORBIDDEN();
    const record = await readLink(env.LINKS, alias);
    const hash = await hashToken(token);
    if (!record || !safeEqual(hash, record.tokenHash)) return FORBIDDEN();
    return alias;
}

/** Lets the owner reload a link in another browser by alias and edit key. */
export async function onRequestGet(context: FunctionContext): Promise<Response> {
    const auth = await authorise(context);
    if (auth instanceof Response) return auth;
    const record = await readLink(context.env.LINKS, auth);
    if (!record) return FORBIDDEN();
    return json({ alias: auth, url: record.url, createdAt: record.createdAt });
}

export async function onRequestPatch(context: FunctionContext): Promise<Response> {
    const auth = await authorise(context);
    if (auth instanceof Response) return auth;

    const body = await readJsonObject(context.request);
    if (!body || typeof body.url !== 'string') return errorResponse(400, 'Send the new url.');
    const destination = validateDestination(body.url);
    if (!destination.ok) return errorResponse(422, destination.reason);
    const problem = destinationProblem(body.url, context.request);
    if (problem) return errorResponse(422, problem);

    const record = await readLink(context.env.LINKS, auth);
    if (!record) return FORBIDDEN();
    const url = new URL(body.url).href;
    await writeLink(context.env.LINKS, auth, { ...record, url });
    return json({ alias: auth, url });
}

export async function onRequestDelete(context: FunctionContext): Promise<Response> {
    const auth = await authorise(context);
    if (auth instanceof Response) return auth;
    await context.env.LINKS.delete(linkKey(auth));
    return json({ deleted: true });
}
