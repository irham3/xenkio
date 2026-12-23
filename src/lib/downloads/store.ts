/**
 * State of every download, read from what the browser cache really holds. Nothing here starts a
 * download by itself: only download() does, and only a click calls it. The cache, fetch and device are
 * passed in, so the rules about shared files can be tested without a browser.
 */
import { runPool } from '@/lib/pool';
import type { Device, DownloadFile, DownloadItem } from './catalog';

export interface Shelf {
    has(url: string): Promise<boolean>;
    /** Must keep nothing when the body fails or is cut off. */
    put(url: string, response: Response): Promise<void>;
    delete(url: string): Promise<void>;
    /** Saved copies of another version of these files, by the address asked about. */
    older(urls: string[]): Promise<Map<string, string[]>>;
    /** Model and engine files kept in this browser that are none of `known`. */
    unlisted(known: string[]): Promise<DownloadFile[]>;
}

export interface ItemState {
    status: 'missing' | 'downloading' | 'saved' | 'unavailable';
    /** Saved: bytes of all its files. Otherwise: bytes a download still has to fetch. */
    size: number;
    /** Bytes fetched by the running download. */
    loaded: number;
    error: string | null;
    /** Whether Remove would free anything. */
    removable: boolean;
    /** Saved items whose files these are, when that is why nothing can be removed. */
    usedBy: string[];
    /** A copy from before an upgrade is saved; it is not used, and a download replaces it. */
    outdated: boolean;
    /** Why this device cannot run it. */
    note: string | null;
    sources: string[];
}

export interface Snapshot {
    items: Record<string, ItemState>;
    /** Bytes of every saved file, shared ones counted once. */
    used: number;
}

export const EMPTY_SNAPSHOT: Snapshot = { items: {}, used: 0 };

export type DownloadOutcome = 'saved' | 'failed' | 'cancelled';

interface StoreOptions {
    items: DownloadItem[];
    shelf: Shelf;
    device: () => Promise<Device>;
    fetch: (url: string, init: RequestInit) => Promise<Response>;
    onStart?: (id: string) => void;
    onFinish?: (id: string, outcome: DownloadOutcome, bytes: number) => void;
}

const PARALLEL = 6;
const NOTIFY_EVERY_MS = 150;

const sum = (files: DownloadFile[]) => files.reduce((total, file) => total + file.bytes, 0);

function describe(error: unknown): string {
    return error instanceof DOMException && error.name === 'QuotaExceededError'
        ? 'Not enough free space in this browser.'
        : 'Download failed. Check your connection and try again.';
}

export function createDownloadStore({ items, shelf, device, fetch, onStart, onFinish }: StoreOptions) {
    const listeners = new Set<() => void>();
    const running = new Map<string, { controller: AbortController; loaded: number; size: number }>();
    const errors = new Map<string, string>();
    const watched = new Set<string>();
    const lists = new Map<string, Promise<DownloadFile[]>>();
    let snapshot: Snapshot = EMPTY_SNAPSHOT;
    let generation = 0;
    let notified = 0;

    const byId = (id: string) => {
        const item = items.find((entry) => entry.id === id);
        if (!item) throw new Error(`No download called ${id}`);
        return item;
    };

    const filesOf = (item: DownloadItem): Promise<DownloadFile[]> => {
        let list = lists.get(item.id);
        if (!list) {
            list = device().then(item.files);
            lists.set(item.id, list);
            // A list that could not be read is asked for again next time.
            list.catch(() => lists.delete(item.id));
        }
        return list;
    };

    const publish = (next: Snapshot) => {
        snapshot = next;
        for (const listener of listeners) listener();
    };

    const patch = (id: string, change: Partial<ItemState>) => {
        const current = snapshot.items[id];
        if (current) publish({ ...snapshot, items: { ...snapshot.items, [id]: { ...current, ...change } } });
    };

    /** Reads the cache once and works out every item's state from it. */
    async function inspect(ids: DownloadItem[]) {
        const entries = await Promise.all(
            ids.map(async (item) => ({ item, files: await filesOf(item).catch(() => null) })),
        );
        const known = new Map<string, number>();
        for (const { files } of entries) for (const file of files ?? []) known.set(file.url, file.bytes);
        const present = new Set<string>();
        await Promise.all([...known.keys()].map(async (url) => (await shelf.has(url)) && present.add(url)));
        const older = await shelf.older([...known.keys()].filter((url) => !present.has(url)));

        const saved = entries.flatMap(({ item, files }) =>
            files?.every((file) => present.has(file.url))
                ? [{ item, urls: new Set(files.map((file) => file.url)) }]
                : [],
        );
        return { entries, known, older, present, saved };
    }

    type Reading = Awaited<ReturnType<typeof inspect>>;

    /**
     * Files of `item` that nothing else needs, saved or on its way. A saved item that is only a part of
     * this one (the light engine inside the full one) does not hold it back; removing the bigger one
     * takes both.
     */
    function removable({ entries, older, present, saved }: Reading, id: string, files: DownloadFile[]) {
        const own = new Set(files.map((file) => file.url));
        const isSaved = saved.some((other) => other.item.id === id);
        const downloading = entries.flatMap(({ item, files: list }) =>
            running.has(item.id) ? [{ item, urls: new Set(list?.map((file) => file.url)) }] : [],
        );
        const holders = [...saved, ...downloading].filter(
            (other) => other.item.id !== id && !(isSaved && [...other.urls].every((url) => own.has(url))),
        );
        const current = files
            .map((file) => file.url)
            .filter((url) => present.has(url) && !holders.some((other) => other.urls.has(url)));
        // Copies from before an upgrade serve nothing, whoever shared them.
        const urls = [...current, ...files.flatMap((file) => older.get(file.url) ?? [])];
        const usedBy = holders.filter((other) => files.some((file) => other.urls.has(file.url)));
        return { urls, usedBy: usedBy.map((other) => other.item.name) };
    }

    async function refresh() {
        const turn = ++generation;
        const wanted = items.filter((item) => !item.onRequest || watched.has(item.id));
        const here = await device();
        const reading = await inspect(wanted);
        if (turn !== generation) return;
        const states: Record<string, ItemState> = {};
        for (const { item, files } of reading.entries) {
            const download = running.get(item.id);
            const note = item.unavailable?.(here) ?? null;
            const all = files ?? [];
            const saved = reading.saved.some((other) => other.item.id === item.id);
            const { urls, usedBy } = removable(reading, item.id, all);
            states[item.id] = {
                status: note ? 'unavailable' : download ? 'downloading' : saved ? 'saved' : 'missing',
                size: download?.size ?? sum(saved ? all : all.filter((file) => !reading.present.has(file.url))),
                loaded: download?.loaded ?? 0,
                error: errors.get(item.id) ?? (files ? null : 'Could not read the file list. Try again.'),
                removable: urls.length > 0,
                usedBy: saved && urls.length === 0 ? usedBy : [],
                outdated: !saved && all.some((file) => reading.older.has(file.url)),
                note,
                sources: [
                    ...new Set(
                        all.flatMap((file) => {
                            const urls = file.mirror ? [file.url, file.mirror] : [file.url];
                            return urls.map((url) =>
                                url.startsWith('https://') ? new URL(url).hostname : 'this site',
                            );
                        }),
                    ),
                ],
            };
        }
        const used = [...reading.present].reduce((total, url) => total + (reading.known.get(url) ?? 0), 0);
        publish({ items: states, used });
    }

    async function request(file: DownloadFile, signal: AbortSignal): Promise<Response> {
        // 'no-store' also tells the service worker to stay out, so only a complete file is kept, by us.
        if (file.range) {
            const { source, start, total } = file.range;
            const interval = `${start}-${start + file.bytes - 1}`;
            const response = await fetch(source, {
                signal,
                cache: 'no-store',
                headers: { Range: `bytes=${interval}` },
            });
            if (
                response.status !== 206 ||
                response.headers.get('content-range') !== `bytes ${interval}/${total}` ||
                !response.body
            ) {
                await response.body?.cancel();
                throw new Error(`Expected bytes ${interval}/${total}, received HTTP ${response.status}`);
            }
            return response;
        }
        const get = async (url: string) => {
            const response = await fetch(url, { signal, cache: 'no-store' });
            if (!response.ok) throw new Error(`${url} answered ${response.status}`);
            return response;
        };
        try {
            return await get(file.url);
        } catch (error) {
            if (!file.mirror || signal.aborted) throw error;
            return get(file.mirror);
        }
    }

    function counted(
        response: Response,
        signal: AbortSignal,
        count: (bytes: number) => void,
        expected?: number,
    ): Response {
        const headers = new Headers(response.headers);
        // The body is already decoded, and Vary would hide the saved copy from a plain lookup.
        for (const name of ['content-encoding', 'content-length', 'vary']) headers.delete(name);
        if (expected !== undefined) headers.delete('content-range');
        let received = 0;
        const counter = new TransformStream<Uint8Array, Uint8Array>({
            transform(chunk, controller) {
                received += chunk.byteLength;
                count(chunk.byteLength);
                controller.enqueue(chunk);
            },
            flush() {
                if (expected !== undefined && received !== expected) throw new Error('Incomplete model part');
            },
        });
        return new Response(response.body?.pipeThrough(counter, { signal }), { headers });
    }

    async function download(id: string) {
        if (running.has(id)) return;
        const item = byId(id);
        const job = { controller: new AbortController(), loaded: 0, size: snapshot.items[id]?.size ?? 0 };
        const { signal } = job.controller;
        running.set(id, job);
        errors.delete(id);
        patch(id, { status: 'downloading', loaded: 0, error: null });
        onStart?.(id);
        let outcome: DownloadOutcome = 'saved';
        try {
            const files = await filesOf(item);
            const missing: DownloadFile[] = [];
            for (const file of files) if (!(await shelf.has(file.url))) missing.push(file);
            job.size = sum(missing);
            patch(id, { size: job.size });
            await runPool(missing, PARALLEL, async (file) => {
                signal.throwIfAborted();
                const response = await request(file, signal);
                await shelf.put(
                    file.url,
                    counted(
                        response,
                        signal,
                        (bytes) => {
                            job.loaded += bytes;
                            if (Date.now() - notified < NOTIFY_EVERY_MS) return;
                            notified = Date.now();
                            patch(id, { loaded: job.loaded });
                        },
                        file.range ? file.bytes : undefined,
                    ),
                );
            });
            const replaced = await shelf.older(files.map((file) => file.url));
            await Promise.all([...replaced.values()].flat().map((url) => shelf.delete(url)));
        } catch (error) {
            outcome = signal.aborted ? 'cancelled' : 'failed';
            if (!signal.aborted) {
                console.error(`Download ${id}:`, error);
                errors.set(id, describe(error));
            }
            // Stops the files still on their way.
            job.controller.abort();
        } finally {
            running.delete(id);
            onFinish?.(id, outcome, job.loaded);
            await refresh();
        }
    }

    /** Saved files no download lists any more, such as a model from before an upgrade. */
    async function unlisted(): Promise<DownloadFile[]> {
        // Lists that need the network are for this site's own files, which are never counted here.
        const lists = await Promise.all(items.filter((item) => !item.onRequest).map(filesOf)).catch(() => null);
        return lists ? shelf.unlisted(lists.flat().map((file) => file.url)) : [];
    }

    return {
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        getSnapshot: () => snapshot,
        /** Adds items whose file list is only read where they are shown, then reads the cache again. */
        watch(ids: string[]) {
            for (const id of ids) watched.add(id);
            return refresh();
        },
        refresh,
        download,
        cancel(id: string) {
            running.get(id)?.controller.abort();
        },
        async remove(id: string) {
            running.get(id)?.controller.abort();
            errors.delete(id);
            const reading = await inspect(items.filter((item) => !item.onRequest || watched.has(item.id)));
            const files = await filesOf(byId(id));
            await Promise.all(removable(reading, id, files).urls.map((url) => shelf.delete(url)));
            await refresh();
        },
        unlisted,
        async removeUnlisted() {
            await Promise.all((await unlisted()).map((file) => shelf.delete(file.url)));
            await refresh();
        },
        /** Removes these downloads at once, shared files included, and every unlisted file. */
        async removeAll(ids: string[]) {
            for (const id of ids) {
                running.get(id)?.controller.abort();
                errors.delete(id);
            }
            const files = (await Promise.all(ids.map((id) => filesOf(byId(id)).catch(() => [])))).flat();
            const urls = [...new Set(files.map((file) => file.url))];
            const older = [...(await shelf.older(urls)).values()].flat();
            const others = (await unlisted()).map((file) => file.url);
            await Promise.all([...urls, ...older, ...others].map((url) => shelf.delete(url)));
            await refresh();
        },
        async isDownloaded(id: string) {
            for (const file of await filesOf(byId(id))) if (!(await shelf.has(file.url))) return false;
            return true;
        },
    };
}
