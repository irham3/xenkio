import { track, type EventProps } from '@/lib/analytics';
import { sizeRange } from '@/lib/analytics-props';
import { DOWNLOADS } from './catalog';
import { detectDevice } from './device';
import { browserShelf } from './shelf';
import { createDownloadStore } from './store';

export { ocrDownloadId } from './catalog';

const reported = new Set<string>();

/** Saving the pages for offline use retries by itself, so a repeat of the same report is dropped until a reload. */
function trackOnce(event: string, props: EventProps): void {
    const key = JSON.stringify([event, props]);
    if (reported.has(key)) return;
    reported.add(key);
    track(event, props);
}

export const downloads = createDownloadStore({
    items: DOWNLOADS,
    shelf: browserShelf(),
    device: detectDevice,
    fetch: (url, init) => fetch(url, init),
    onStart: (id) => trackOnce('offline_download_started', { download: id }),
    onFinish: (id, outcome, bytes) =>
        trackOnce('offline_download_finished', { download: id, outcome, size: sizeRange(bytes) }),
});

export class MissingDownloadError extends Error {
    constructor(readonly id: string) {
        const name = DOWNLOADS.find((item) => item.id === id)?.name ?? id;
        super(`${name} is not downloaded yet. Download it first.`);
        this.name = 'MissingDownloadError';
    }
}

/** Every engine loader calls this first, so no tool can pull a model that was not asked for. */
export async function assertDownloaded(id: string): Promise<void> {
    if (!(await downloads.isDownloaded(id))) throw new MissingDownloadError(id);
}
