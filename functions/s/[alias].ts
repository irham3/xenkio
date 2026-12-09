import { missingSetup } from '../_lib/http';
import { aliasFromRequest, readLink } from '../_lib/links';
import type { FunctionContext } from '../_lib/env';

const NOT_FOUND_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Link not found</title></head><body style="font-family:sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem"><h1>Link not found</h1><p>This short link does not exist or its owner deleted it.</p><p><a href="/tools/link-shortener">Make a short link</a></p></body></html>`;

async function redirect({ request, env }: FunctionContext): Promise<Response> {
    const unavailable = missingSetup(env, false);
    if (unavailable) return unavailable;
    const alias = aliasFromRequest(request, '/s/');
    const record = alias === null ? null : await readLink(env.LINKS, alias);
    const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' };
    if (!record) {
        return new Response(request.method === 'HEAD' ? null : NOT_FOUND_HTML, {
            status: 404,
            headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' },
        });
    }
    return new Response(null, { status: 302, headers: { ...headers, Location: record.url } });
}

export const onRequestGet = redirect;
export const onRequestHead = redirect;
