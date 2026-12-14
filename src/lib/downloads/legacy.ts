/**
 * Before models were downloaded only on request, Tesseract kept a second copy of its language data in
 * IndexedDB (the idb-keyval database). Nothing reads it now, so it is listed only to be removed.
 */
import type { DownloadFile } from './catalog';

const DATABASE = 'keyval-store';
const STORE = 'keyval';
export const LEGACY_OCR_PREFIX = 'idb:';

const done = <T>(request: IDBRequest<T>) =>
    new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

/** Empty where the database was never created; opening it would create it, so it is looked up first. */
export async function legacyOcrData(): Promise<DownloadFile[]> {
    try {
        const names = (await indexedDB.databases()).map((database) => database.name);
        if (!names.includes(DATABASE)) return [];
        const database = await done(indexedDB.open(DATABASE));
        try {
            const store = database.transaction(STORE).objectStore(STORE);
            const [keys, values] = await Promise.all([done(store.getAllKeys()), done(store.getAll())]);
            return keys.flatMap((key, index) => {
                const value: unknown = values[index];
                const name = String(key);
                return name.endsWith('.traineddata') && value instanceof Uint8Array
                    ? [{ url: LEGACY_OCR_PREFIX + name, bytes: value.byteLength }]
                    : [];
            });
        } finally {
            database.close();
        }
    } catch {
        return [];
    }
}

export async function removeLegacyOcrData(): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    await new Promise<void>((resolve) => {
        const request = indexedDB.deleteDatabase(DATABASE);
        request.onsuccess = request.onerror = request.onblocked = () => resolve();
    });
}
