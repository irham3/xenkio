import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Env, KVNamespaceLike } from './_lib/env';
import { onRequestGet } from './s/[alias]';
import { onRequestPost } from './api/links/index';
import { onRequestDelete, onRequestPatch } from './api/links/[alias]';

function memoryKv(): KVNamespaceLike {
    const store = new Map<string, string>();
    return {
        get: async (key) => store.get(key) ?? null,
        put: async (key, value) => void store.set(key, value),
        delete: async (key) => void store.delete(key),
    };
}

const ORIGIN = 'https://xenkio.test';
const env: Env = { LINKS: memoryKv(), TURNSTILE_SECRET: 'test-secret' };

function call(
    handler: (c: { request: Request; env: Env }) => Response | Promise<Response>,
    method: string,
    path: string,
    options: { body?: unknown; token?: string } = {},
) {
    const headers: Record<string, string> = { 'CF-Connecting-IP': '203.0.113.7' };
    if (options.token) headers.Authorization = `Bearer ${options.token}`;
    const request = new Request(`${ORIGIN}${path}`, {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    return Promise.resolve(handler({ request, env }));
}

afterEach(() => vi.unstubAllGlobals());

describe('short link lifecycle', () => {
    it('creates, redirects, edits with the key, refuses a wrong key, then deletes', async () => {
        vi.stubGlobal('fetch', async () => Response.json({ success: true }));

        const created = await call(onRequestPost, 'POST', '/api/links', {
            body: { url: 'https://example.com/a', alias: 'promo-natal', turnstile: 'ok' },
        });
        expect(created.status).toBe(201);
        const { shortUrl, manageToken } = (await created.json()) as { shortUrl: string; manageToken: string };
        expect(shortUrl).toBe(`${ORIGIN}/s/promo-natal`);

        const taken = await call(onRequestPost, 'POST', '/api/links', {
            body: { url: 'https://example.com/b', alias: 'promo-natal', turnstile: 'ok' },
        });
        expect(taken.status).toBe(409);

        const hit = await call(onRequestGet, 'GET', '/s/promo-natal');
        expect(hit.status).toBe(302);
        expect(hit.headers.get('Location')).toBe('https://example.com/a');

        const wrong = await call(onRequestPatch, 'PATCH', '/api/links/promo-natal', {
            body: { url: 'https://evil.test' },
            token: 'not-the-key',
        });
        expect(wrong.status).toBe(403);

        const edited = await call(onRequestPatch, 'PATCH', '/api/links/promo-natal', {
            body: { url: 'https://example.com/new' },
            token: manageToken,
        });
        expect(edited.status).toBe(200);
        expect((await call(onRequestGet, 'GET', '/s/promo-natal')).headers.get('Location')).toBe(
            'https://example.com/new',
        );

        const removed = await call(onRequestDelete, 'DELETE', '/api/links/promo-natal', { token: manageToken });
        expect(removed.status).toBe(200);
        expect((await call(onRequestGet, 'GET', '/s/promo-natal')).status).toBe(404);
    });

    it('refuses a failed human check and a link that points at another short link', async () => {
        vi.stubGlobal('fetch', async () => Response.json({ success: false }));
        const bot = await call(onRequestPost, 'POST', '/api/links', {
            body: { url: 'https://example.com', turnstile: 'bad' },
        });
        expect(bot.status).toBe(403);

        const loop = await call(onRequestPost, 'POST', '/api/links', {
            body: { url: `${ORIGIN}/s/other`, turnstile: 'ok' },
        });
        expect(loop.status).toBe(422);
    });

    it('refuses a body over the size limit', async () => {
        const big = await call(onRequestPost, 'POST', '/api/links', {
            body: { url: 'https://example.com', turnstile: 'x'.repeat(5000) },
        });
        expect(big.status).toBe(413);
    });

    it('answers 503 instead of crashing when the KV binding is missing', async () => {
        const request = new Request(`${ORIGIN}/s/anything`);
        const answer = await onRequestGet({ request, env: {} as Env });
        expect(answer.status).toBe(503);
    });
});
