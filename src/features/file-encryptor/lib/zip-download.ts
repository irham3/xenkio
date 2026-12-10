import { makeZip } from 'client-zip';
import { save, type BatchEntry } from '@/lib/batch-download';

/** Streams the results into one ZIP, without first reading each of them into memory. */
export async function downloadZipped(entries: BatchEntry[], name: string): Promise<void> {
    const files = entries.map((entry) => ({ name: entry.name, input: new File([entry.blob], entry.name) }));
    save(await new Response(makeZip(files)).blob(), name);
}
