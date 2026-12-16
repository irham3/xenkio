import { makeZip } from 'client-zip';
import { chooseDestination } from '@/features/file-encryptor/lib/destination';
import { save } from '@/lib/batch-download';

export interface Renamed {
    name: string;
    file: File;
}

/** One photo downloads as it is; several as one ZIP that keeps each file's date. */
export async function download(photos: Renamed[]): Promise<void> {
    if (photos.length === 1) return save(photos[0].file, photos[0].name);
    const entries = photos.map(({ name, file }) => ({ name, input: file, lastModified: file.lastModified }));
    save(await new Response(makeZip(entries)).blob(), 'renamed-photos.zip');
}

/**
 * Writes copies under the new names into a place the person picks; existing files are never
 * overwritten. Must be called straight from a click. Returns what to tell the person.
 */
export async function saveToDisk(photos: Renamed[]): Promise<string | null> {
    const destination = await chooseDestination(photos.map((photo) => photo.name));
    if (!destination) return null;
    if (destination.handles.length === 0) {
        await download(photos);
        return 'Folder access is blocked here, so the photos were downloaded instead.';
    }
    for (const [index, handle] of destination.handles.entries()) {
        try {
            const writable = await handle!.createWritable();
            await writable.write(photos[index].file);
            await writable.close();
        } catch (error) {
            // Leave no empty files behind for the ones that were not written
            for (let left = index; left < photos.length; left++) await destination.discard(left);
            throw error;
        }
    }
    const moved = destination.names.filter((name, index) => name !== photos[index].name).length;
    const saved = `Saved ${photos.length} ${photos.length === 1 ? 'copy' : 'copies'}.`;
    return moved > 0 ? `${saved} ${moved} got a number because the folder already had that name.` : saved;
}
