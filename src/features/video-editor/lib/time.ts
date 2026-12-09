/**
 * Reads a time typed by a person: seconds ("75", "75.5"), minutes and seconds ("1:15.5") or hours too
 * ("0:01:15"). Returns seconds, or null when the text is not a time.
 */
export function parseTime(text: string): number | null {
    const trimmed = text.trim().replace(',', '.');
    if (!/^\d+(:\d+){0,2}(\.\d+)?$/.test(trimmed)) return null;
    const parts = trimmed.split(':');
    const seconds = Number(parts.pop());
    const minutes = parts.length ? Number(parts.pop()) : 0;
    const hours = parts.length ? Number(parts.pop()) : 0;
    // "1:75" is not a time: the seconds part of m:ss must stay under a minute, and so must minutes beside hours
    if (minutes > 0 || hours > 0 || text.includes(':')) {
        if (seconds >= 60) return null;
        if (hours > 0 && minutes >= 60) return null;
    }
    return hours * 3600 + minutes * 60 + seconds;
}

/** Shows seconds as m:ss.t (or h:mm:ss.t), the form parseTime reads back. */
export function formatTime(totalSeconds: number, decimals = 1): string {
    const safe = Math.max(0, totalSeconds);
    const factor = 10 ** decimals;
    // Round once, up front, so 59.96 shows as 1:00.0 and not 0:60.0
    const rounded = Math.round(safe * factor) / factor;
    const hours = Math.floor(rounded / 3600);
    const minutes = Math.floor((rounded % 3600) / 60);
    const seconds = rounded - hours * 3600 - minutes * 60;
    const secText = seconds.toFixed(decimals).padStart(decimals > 0 ? decimals + 3 : 2, '0');
    if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${secText}`;
    return `${minutes}:${secText}`;
}

/** Short label for file names, such as "1m02s" or "12.4s". */
export function fileTimeLabel(seconds: number): string {
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    const minutes = Math.floor(seconds / 60);
    const rest = Math.floor(seconds % 60);
    return `${minutes}m${String(rest).padStart(2, '0')}s`;
}
