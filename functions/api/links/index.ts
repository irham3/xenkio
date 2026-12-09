import { randomAlias, normalizeAlias, validateAlias, validateDestination } from '../../_lib/alias';
import type { FunctionContext } from '../../_lib/env';
import { clientIp, errorResponse, isSameOrigin, json, missingSetup, readJsonObject } from '../../_lib/http';
import { destinationProblem, readLink, shortUrlFor, writeLink } from '../../_lib/links';
import { takeCreateSlot } from '../../_lib/rate-limit';
import { hashToken, newToken } from '../../_lib/token';
import { verifyTurnstile } from '../../_lib/turnstile';

const RANDOM_ALIAS_ATTEMPTS = 5;

export async function onRequestPost({ request, env }: FunctionContext): Promise<Response> {
    const unavailable = missingSetup(env, true);
    if (unavailable) return unavailable;
    if (!isSameOrigin(request)) return errorResponse(403, 'Cross-site requests are not allowed.');

    const body = await readJsonObject(request);
    if (!body) return errorResponse(413, 'Send a small JSON body.');
    const { url, alias: requestedAlias, turnstile } = body;
    if (typeof url !== 'string' || typeof turnstile !== 'string') {
        return errorResponse(400, 'Send a url and a Turnstile token.');
    }
    if (requestedAlias !== undefined && typeof requestedAlias !== 'string') {
        return errorResponse(400, 'The alias must be text.');
    }

    const ip = clientIp(request);
    if (!(await takeCreateSlot(env.LINKS, ip))) {
        return errorResponse(429, 'Too many links created from this connection. Try again in an hour.');
    }

    const destination = validateDestination(url);
    if (!destination.ok) return errorResponse(422, destination.reason);
    const problem = destinationProblem(url, request);
    if (problem) return errorResponse(422, problem);

    const custom = requestedAlias ? normalizeAlias(requestedAlias) : null;
    if (custom !== null) {
        const aliasCheck = validateAlias(custom);
        if (!aliasCheck.ok) return errorResponse(422, aliasCheck.reason);
    }

    if (!(await verifyTurnstile(env.TURNSTILE_SECRET, turnstile, ip))) {
        return errorResponse(403, 'The human check failed. Reload the page and try again.');
    }

    let alias = custom;
    if (alias !== null) {
        if (await readLink(env.LINKS, alias)) return errorResponse(409, 'That alias is already taken.');
    } else {
        for (let attempt = 0; attempt < RANDOM_ALIAS_ATTEMPTS && alias === null; attempt++) {
            const candidate = randomAlias();
            if (!(await readLink(env.LINKS, candidate))) alias = candidate;
        }
        if (alias === null) return errorResponse(503, 'Could not pick a free alias. Try again.');
    }

    const manageToken = newToken();
    await writeLink(env.LINKS, alias, {
        url: new URL(url).href,
        tokenHash: await hashToken(manageToken),
        createdAt: Date.now(),
    });
    return json({ alias, shortUrl: shortUrlFor(request, alias), manageToken }, 201);
}
