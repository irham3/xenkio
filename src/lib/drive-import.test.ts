import { afterEach, describe, expect, it, vi } from 'vitest';
import { DriveImportError, fetchDriveFile, parseDriveLink, readDriveRange } from './drive-import';

const ID = '1g5Qm2osho3MXrRNBIAe5AKLedO30TSuw';

describe('parseDriveLink', () => {
    it.each([
        `https://drive.google.com/file/d/${ID}/view?usp=sharing`,
        `https://drive.google.com/file/u/0/d/${ID}/view`,
        `https://drive.google.com/open?id=${ID}`,
        `https://drive.google.com/uc?export=download&id=${ID}`,
        `drive.google.com/file/d/${ID}`,
    ])('reads the id from %s', (url) => {
        expect(parseDriveLink(url)).toEqual({ ok: true, link: { id: ID, resourceKey: undefined } });
    });

    it('keeps the resource key of older links', () => {
        const parsed = parseDriveLink(`https://drive.google.com/file/d/${ID}/view?resourcekey=0-abc`);
        expect(parsed).toEqual({ ok: true, link: { id: ID, resourceKey: '0-abc' } });
    });

    it('drops a resource key that is not plain characters', () => {
        const parsed = parseDriveLink(`https://drive.google.com/file/d/${ID}/view?resourcekey=a%0D%0Ab`);
        expect(parsed).toEqual({ ok: true, link: { id: ID, resourceKey: undefined } });
    });

    it.each([
        ['', 'empty'],
        ['https://example.com/file/d/' + ID, 'not-drive'],
        ['https://drive.google.com/drive/folders/' + ID, 'folder'],
        ['https://docs.google.com/document/d/' + ID + '/edit', 'google-doc'],
        ['https://drive.google.com/file/d/short', 'no-id'],
    ])('rejects %j as %s', (url, problem) => {
        expect(parseDriveLink(url)).toEqual({ ok: false, problem });
    });
});

describe('fetchDriveFile', () => {
    afterEach(() => vi.unstubAllGlobals());

    const link = { id: ID };
    const meta = (size: number) =>
        new Response(JSON.stringify({ name: 'clip.mp4', size: String(size), mimeType: 'video/mp4' }));

    it('only issues body-less GET requests and returns the bytes', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(meta(3))
            .mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3])));
        vi.stubGlobal('fetch', fetchMock);

        const file = await fetchDriveFile(link, { maxBytes: 100 });

        expect(file.name).toBe('clip.mp4');
        expect(file.size).toBe(3);
        for (const [, init] of fetchMock.mock.calls) {
            expect(init.method).toBe('GET');
            expect(init.body).toBeUndefined();
        }
    });

    it('refuses an oversize file before downloading it', async () => {
        const fetchMock = vi.fn().mockResolvedValueOnce(meta(500));
        vi.stubGlobal('fetch', fetchMock);

        await expect(fetchDriveFile(link, { maxBytes: 100 })).rejects.toMatchObject({ code: 'too-large' });
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('reports a private file as not public', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('{}', { status: 403 })));

        const err = await fetchDriveFile(link, { maxBytes: 100 }).catch((e: unknown) => e);
        expect(err).toBeInstanceOf(DriveImportError);
        expect(err).toMatchObject({ code: 'not-public' });
    });
});

describe('readDriveRange', () => {
    afterEach(() => vi.unstubAllGlobals());

    const remote = { link: { id: ID }, name: 'clip.mp4', size: 1000, mimeType: 'video/mp4' };

    it('asks for exactly the bytes it needs', async () => {
        const fetchMock = vi.fn().mockResolvedValueOnce(new Response(new Uint8Array(10), { status: 206 }));
        vi.stubGlobal('fetch', fetchMock);

        await readDriveRange(remote, 100, 110);

        const headers: Headers = fetchMock.mock.calls[0][1].headers;
        expect(headers.get('Range')).toBe('bytes=100-109');
    });

    it('rejects when Drive ignores the range and sends the whole file', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(new Uint8Array(10), { status: 200 })));

        await expect(readDriveRange(remote, 0, 10)).rejects.toMatchObject({ code: 'failed' });
    });

    it('explains a refused download that surfaces as a network failure', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')));

        await expect(readDriveRange(remote, 0, 10)).rejects.toMatchObject({ code: 'quota' });
    });
});
