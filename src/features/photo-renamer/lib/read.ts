import { parseExifDate, type Photo } from './rename';

/** The capture date of one photo. A file without readable metadata simply has none. */
export async function readPhoto(file: File): Promise<Photo> {
    try {
        const tags: unknown = await (
            await import('exifr')
        ).default.parse(file, {
            pick: ['DateTimeOriginal', 'CreateDate'],
            reviveValues: false,
        });
        if (typeof tags !== 'object' || tags === null) return { file, taken: null };
        const taken =
            ('DateTimeOriginal' in tags ? parseExifDate(tags.DateTimeOriginal) : null) ??
            ('CreateDate' in tags ? parseExifDate(tags.CreateDate) : null);
        return { file, taken };
    } catch {
        return { file, taken: null };
    }
}
