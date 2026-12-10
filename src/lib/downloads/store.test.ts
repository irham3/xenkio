import { describe, expect, it, vi } from 'vitest';
import type { DownloadItem } from './catalog';
import { createDownloadStore, type Shelf } from './store';

const item = (id: string, urls: string[]): DownloadItem => ({
    id,
    name: id,
    purpose: '',
    group: 'Pictures',
    files: () => urls.map((url) => ({ url, bytes: 3 })),
});

function setup(broken: string[] = []) {
    const kept = new Set<string>();
    const shelf: Shelf = {
        has: async (url) => kept.has(url),
        // Like Cache.put: a body that fails stores nothing.
        put: async (url, response) => {
            await response.arrayBuffer();
            kept.add(url);
        },
        delete: async (url) => {
            kept.delete(url);
        },
    };
    const store = createDownloadStore({
        items: [item('light', ['/a']), item('full', ['/a', '/b']), item('other', ['/a', '/c'])],
        shelf,
        device: async () => ({ gpu: false, f16: false, simd: true, relaxedSimd: false }),
        fetch: async (url) =>
            broken.includes(url) ? new Response(null, { status: 500 }) : new Response('abc', { status: 200 }),
    });
    return { store, kept };
}

describe('download store', () => {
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
});
