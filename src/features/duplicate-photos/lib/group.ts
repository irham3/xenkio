import { similarity, type Fingerprint } from './hash';

export interface Photo {
    id: number;
    name: string;
    path: string;
    bytes: number;
    width: number;
    height: number;
    print: Fingerprint;
}

/** Best copy first: most pixels, then largest file. */
export const better = (a: Photo, b: Photo) =>
    b.width * b.height - a.width * a.height || b.bytes - a.bytes || a.path.localeCompare(b.path);

/**
 * Groups of two or more alike photos, each led by its best copy. A photo joins a group only when it is alike
 * enough to that leader, so a chain of small steps cannot pull unrelated photos together.
 */
export function groupPhotos(photos: Photo[], threshold: number): Photo[][] {
    const groups: Photo[][] = [];
    for (const photo of [...photos].sort(better)) {
        let home: Photo[] | undefined;
        let closest = threshold;
        for (const group of groups) {
            const score = similarity(photo.print, group[0].print);
            if (score >= closest) [home, closest] = [group, score];
        }
        if (home) home.push(photo);
        else groups.push([photo]);
    }
    return groups.filter((group) => group.length > 1);
}

const quoted = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

/** Every photo with its group (empty when it has no double) and whether it is to be kept. */
export function toCsv(photos: Photo[], groups: Photo[][], removed: ReadonlySet<number>): string {
    const groupOf = new Map(groups.flatMap((group, i) => group.map((photo) => [photo.id, i + 1] as const)));
    const rows = photos.map((photo) =>
        [
            quoted(photo.path),
            groupOf.get(photo.id) ?? '',
            removed.has(photo.id) ? 'remove' : 'keep',
            `${photo.width}x${photo.height}`,
            photo.bytes,
        ].join(','),
    );
    return ['File,Group,Mark,Pixels,Bytes', ...rows].join('\r\n') + '\r\n';
}
