/**
 * Reads a time typed by a person: plain seconds (`62.5`), `m:ss` (`1:02.5`) or `h:mm:ss` (`1:01:02.5`).
 * Returns seconds, or null when the text is not a valid time. Minutes and seconds after the first part must be
 * below 60, so `1:75` is rejected instead of being read as 2:15.
 */
export function parseTime(text: string): number | null {
    const value = text.trim().replace(',', '.');
    if (value === '') return null;
    const parts = value.split(':');
    if (parts.length > 3) return null;
    if (!parts.every((part, i) => (i === parts.length - 1 ? /^\d+(\.\d*)?$|^\.\d+$/ : /^\d+$/).test(part))) {
        return null;
    }
    const numbers = parts.map(Number);
    if (numbers.slice(1).some((n) => n >= 60)) return null;
    return numbers.reduce((total, n) => total * 60 + n, 0);
}

/** Shows seconds as `m:ss.cc`, or `h:mm:ss.cc` from one hour, rounded to hundredths. */
export function formatTime(seconds: number, decimals = 2): string {
    const scale = 10 ** decimals;
    const total = Math.round(Math.max(0, seconds) * scale) / scale;
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = (total % 60).toFixed(decimals).padStart(decimals > 0 ? 3 + decimals : 2, '0');
    if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${secs}`;
    return `${minutes}:${secs}`;
}

/** Shows a length in words-friendly form for summaries: `3.4 s`, `2 min 05 s`, `1 h 02 min`. */
export function formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds.toFixed(1)} s`;
    const whole = Math.round(seconds);
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    const secs = whole % 60;
    if (hours > 0) return `${hours} h ${String(minutes).padStart(2, '0')} min`;
    return `${minutes} min ${String(secs).padStart(2, '0')} s`;
}
