import { stripJpeg } from './jpeg';

/** The kinds of file whose metadata can be edited or removed, found from the first bytes. */
export type CleanableFormat = 'pdf' | 'office' | 'jpeg';

export function detectFormat(head: Uint8Array): CleanableFormat | null {
    const text = String.fromCharCode(...head);
    if (text.includes('%PDF-')) return 'pdf';
    if (text.startsWith('PK\u0003\u0004')) return 'office';
    if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'jpeg';
    return null;
}

export interface CleanedFile {
    blob: Blob;
    /** What was removed, for a photo; null for documents, whose fields are all cleared. */
    removed: string[] | null;
}

/** Removes all metadata from one PDF, Office document or JPEG and returns the copy. */
export async function cleanFile(file: File): Promise<CleanedFile> {
    const format = detectFormat(new Uint8Array(await file.slice(0, 1024).arrayBuffer()));
    if (!format) throw new Error('The metadata inside this type of file cannot be removed here.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (format === 'jpeg') {
        const { bytes: cleaned, removed } = stripJpeg(bytes);
        return { blob: new Blob([cleaned], { type: file.type }), removed };
    }
    const cleaned =
        format === 'pdf'
            ? await (await import('./pdf')).cleanPdf(bytes)
            : await (await import('./office')).cleanOffice(bytes);
    return { blob: new Blob([cleaned], { type: file.type }), removed: null };
}
