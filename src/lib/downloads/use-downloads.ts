'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { downloads } from './index';
import { EMPTY_SNAPSHOT } from './store';

/**
 * The state of every download, read again when the page comes back to the front, so another tab's
 * downloads show too. Pass the ids you display.
 */
export function useDownloads(ids: string[]) {
    const snapshot = useSyncExternalStore(downloads.subscribe, downloads.getSnapshot, () => EMPTY_SNAPSHOT);
    const key = ids.join(' ');

    useEffect(() => {
        const read = () => void downloads.watch(key.split(' '));
        read();
        window.addEventListener('focus', read);
        return () => window.removeEventListener('focus', read);
    }, [key]);

    return snapshot;
}

/** Whether one download is ready to use; false while the cache is still being read. */
export function useDownloaded(id: string): boolean {
    return useDownloads([id]).items[id]?.status === 'saved';
}
