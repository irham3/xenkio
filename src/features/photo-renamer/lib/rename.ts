/** Wall clock time as written by the camera: EXIF dates carry no time zone, so none is applied. */
export interface Stamp {
    year: string;
    month: string;
    day: string;
    hour: string;
    minute: string;
    second: string;
}

export interface Photo {
    file: File;
    /** When the camera says the photo was taken, if the file records it. */
    taken: Stamp | null;
}

/** What to do with a photo that records no capture date. */
export type Fallback = 'file-date' | 'skip';

export interface Planned {
    file: File;
    /** Null when the photo is left out. */
    name: string | null;
    source: 'taken' | 'file-date' | 'skipped';
}

export const TOKENS = ['{YYYY}', '{YY}', '{MM}', '{DD}', '{hh}', '{mm}', '{ss}', '{name}', '{n}'] as const;
export const DEFAULT_PATTERN = '{YYYY}-{MM}-{DD}_{hh}{mm}{ss}';

/** Reads "2024:03:09 14:05:07". Cameras with an unset clock write zeros, which count as no date. */
export function parseExifDate(value: unknown): Stamp | null {
    if (typeof value !== 'string') return null;
    const match = /^(\d{4})[:-](\d{2})[:-](\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(value.trim());
    if (!match) return null;
    const [, year, month, day, hour, minute, second] = match;
    if (year === '0000' || month === '00' || day === '00') return null;
    return { year, month, day, hour, minute, second };
}

function localStamp(time: number): Stamp {
    const date = new Date(time);
    const two = (value: number) => String(value).padStart(2, '0');
    return {
        year: String(date.getFullYear()),
        month: two(date.getMonth() + 1),
        day: two(date.getDate()),
        hour: two(date.getHours()),
        minute: two(date.getMinutes()),
        second: two(date.getSeconds()),
    };
}

/** Characters that Windows, macOS or the browser's folder access refuse in a file name. */
const FORBIDDEN = /[\\/:*?"<>|\u0000-\u001f]/g;

function fill(pattern: string, stamp: Stamp, original: string, number: string): string {
    const values: Record<(typeof TOKENS)[number], string> = {
        '{YYYY}': stamp.year,
        '{YY}': stamp.year.slice(2),
        '{MM}': stamp.month,
        '{DD}': stamp.day,
        '{hh}': stamp.hour,
        '{mm}': stamp.minute,
        '{ss}': stamp.second,
        '{name}': original,
        '{n}': number,
    };
    return TOKENS.reduce((name, token) => name.replaceAll(token, () => values[token]), pattern);
}

const sortKey = (stamp: Stamp | null) => (stamp ? Object.values(stamp).join('') : '');

/**
 * The new name of every photo, oldest first. `{n}` counts in that order. Two photos never get the
 * same name, compared without case as most disks do: later ones get " (2)", " (3)".
 */
export function planNames(photos: Photo[], pattern: string, fallback: Fallback): Planned[] {
    const dated = photos.map(({ file, taken }) => ({
        file,
        stamp: taken ?? (fallback === 'file-date' ? localStamp(file.lastModified) : null),
        source: taken ? ('taken' as const) : ('file-date' as const),
    }));
    dated.sort(
        (a, b) =>
            Number(!a.stamp) - Number(!b.stamp) ||
            sortKey(a.stamp).localeCompare(sortKey(b.stamp)) ||
            a.file.name.localeCompare(b.file.name, undefined, { numeric: true }),
    );

    const width = Math.max(3, String(dated.length).length);
    const used = new Set<string>();
    let count = 0;
    return dated.map(({ file, stamp, source }) => {
        if (!stamp) return { file, name: null, source: 'skipped' };
        const dot = file.name.lastIndexOf('.');
        const original = dot > 0 ? file.name.slice(0, dot) : file.name;
        const extension = dot > 0 ? file.name.slice(dot) : '';
        const number = String(++count).padStart(width, '0');
        const base =
            fill(pattern, stamp, original, number)
                .replace(FORBIDDEN, '-')
                .replace(/^[.\s]+|[.\s]+$/g, '') || original;
        let name = base + extension;
        for (let copy = 2; used.has(name.toLowerCase()); copy++) name = `${base} (${copy})${extension}`;
        used.add(name.toLowerCase());
        return { file, name, source };
    });
}
