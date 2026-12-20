import { describe, expect, it, vi } from 'vitest';
import { enginePath } from '@/lib/engine-path';
import type { DownloadItem } from './catalog';
import { modelParts } from './parts';
import { olderCopies } from './shelf';
import { createDownloadStore, type Shelf } from './store';

const item = (id: string, urls: string[]): DownloadItem => ({
    id,
    name: id,
    purpose: '',
    group: 'Pictures',
    files: () => urls.map((url) => ({ url, bytes: 3 })),
});

const ORIGIN = 'https://site.test';
const engine = (version: string) => enginePath('/vendor/pdf/worker.mjs', { '/vendor/pdf': version });

function setup(broken: string[] = [], fetchPart?: (init: RequestInit) => Response) {
    const kept = new Set<string>();
    const shelf: Shelf = {
        has: async (url) => kept.has(url),
        // Like Cache.put: a body that fails stores nothing.
        put: async (url, response) => {
            await response.arrayBuffer();
            kept.add(url);
        },
        delete: async (url) => {
            kept.delete(url.replace(ORIGIN, ''));
        },
        older: async (urls) =>
            olderCopies(
                urls,
                [...kept].map((url) => ORIGIN + url),
                ORIGIN,
            ),
        unlisted: async (known) => [...kept].filter((url) => !known.includes(url)).map((url) => ({ url, bytes: 3 })),
    };
    const store = createDownloadStore({
        items: [
            item('light', ['/a']),
            item('full', ['/a', '/b']),
            item('other', ['/a', '/c']),
            item('engine', [engine('22222222')]),
            { ...item('blur', []), files: () => modelParts(ORIGIN + '/blur', 3) },
        ],
        shelf,
        device: async () => ({ gpu: false, f16: false, simd: true, relaxedSimd: false }),
        fetch: async (url, init) =>
            fetchPart
                ? fetchPart(init)
                : broken.includes(url)
                  ? new Response(null, { status: 500 })
                  : new Response('abc', { status: 200 }),
    });
    return { store, kept };
}

describe('download store', () => {
    it('keeps a model part only after the requested byte range arrives in full', async () => {
        const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
        let body = 'ab';
        const { store, kept } = setup([], (init) => {
            expect(new Headers(init.headers).get('Range')).toBe('bytes=0-2');
            return new Response(body, { status: 206, headers: { 'Content-Range': 'bytes 0-2/3' } });
        });
        await store.download('blur');
        expect(kept.size).toBe(0);
        body = 'abc';
        await store.download('blur');
        expect(await store.isDownloaded('blur')).toBe(true);
        logged.mockRestore();
    });

    it('never counts a half download as saved', async () => {
        const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
        const { store } = setup(['/b']);
        await store.download('full');
        expect(await store.isDownloaded('full')).toBe(false);
        expect(store.getSnapshot().items.full.status).toBe('missing');
        expect(store.getSnapshot().items.full.error).toContain('Download failed');
        logged.mockRestore();
    });

    it('keeps the files another saved item needs, and takes a smaller one inside it', async () => {
        const { store, kept } = setup();
        await store.download('full');
        await store.download('other');
        await store.remove('full');
        expect([...kept].sort()).toEqual(['/a', '/c']);
        await store.remove('other');
        expect(kept.size).toBe(0);
    });

    it('removes every download and leftover file at once', async () => {
        const { store, kept } = setup();
        await store.download('full');
        await store.download('other');
        kept.add('/leftover');
        expect((await store.unlisted()).map((file) => file.url)).toEqual(['/leftover']);
        await store.removeAll(['light', 'full', 'other']);
        expect(kept.size).toBe(0);
    });

    it('never uses an engine saved before an upgrade, and replaces it on download', async () => {
        const { store, kept } = setup();
        kept.add(engine('11111111'));
        await store.refresh();
        expect(await store.isDownloaded('engine')).toBe(false);
        expect(store.getSnapshot().items.engine).toMatchObject({ status: 'missing', outdated: true, removable: true });
        await store.download('engine');
        expect([...kept]).toEqual([engine('22222222')]);
    });
});
