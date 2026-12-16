export function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const units = ['KB', 'MB', 'GB'];
    let value = bytes / 1024;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit++;
    }
    return `${value.toFixed(value < 10 ? 2 : 1)} ${units[unit]}`;
}

/** Turns engine errors into a next step for the person; anything unrecognised becomes the fallback. */
export function friendly(message: string, fallback = message): string {
    if (/memory|allocation|RangeError/i.test(message)) {
        return 'The browser ran out of memory. Cut a shorter part, pick a smaller size, or close other tabs.';
    }
    if (/decode|codec|unsupported/i.test(message) && !/Try/.test(message)) {
        return 'This browser cannot read this video format. Try Chrome or Edge, or convert it to MP4 first.';
    }
    return fallback;
}
