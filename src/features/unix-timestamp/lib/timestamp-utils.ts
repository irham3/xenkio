import { ConversionResult, DetectedUnit, TimestampUnit } from '../types';

/**
 * Parse a timestamp string, detecting its unit from its size
 */
export function parseTimestamp(input: string): { ms: number; unit: DetectedUnit } | null {
    const trimmed = input.trim();
    if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
        return null;
    }

    const value = Number(trimmed);
    const size = Math.abs(value);
    // Seconds up to about the year 3000; each finer unit is three digits longer.
    // toFixed drops float noise such as 1.001 * 1000 = 1000.9999999999999 before truncating to a whole ms.
    if (size <= 32503680000) return { ms: Math.floor(Number((value * 1000).toFixed(6))), unit: 'seconds' };
    if (size < 1e14) return { ms: Math.floor(value), unit: 'milliseconds' };
    if (size < 1e17) return { ms: Math.floor(value / 1e3), unit: 'microseconds' };
    return { ms: Math.floor(value / 1e6), unit: 'nanoseconds' };
}

/**
 * Value of a point in time in the given unit
 */
export function fromMilliseconds(ms: number, unit: TimestampUnit): number {
    return unit === 'seconds' ? Math.floor(ms / 1000) : ms;
}

/** Value for a datetime-local input, in the visitor's own time zone. */
export function toDateTimeLocal(date: Date): string {
    const pad = (value: number) => String(value).padStart(2, '0');
    return (
        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
        `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
    );
}

/**
 * Get relative time string
 */
export function getRelativeTime(date: Date, now = new Date()): string {
    const diff = now.getTime() - date.getTime();
    const absDiff = Math.abs(diff);
    const isFuture = diff < 0;

    const seconds = Math.floor(absDiff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const weeks = Math.floor(days / 7);
    const months = Math.min(Math.floor(days / 30), 11);
    const years = Math.floor(days / 365);

    let timeString: string;

    if (seconds < 5) {
        return 'just now';
    } else if (seconds < 60) {
        timeString = `${seconds} second${seconds !== 1 ? 's' : ''}`;
    } else if (minutes < 60) {
        timeString = `${minutes} minute${minutes !== 1 ? 's' : ''}`;
    } else if (hours < 24) {
        timeString = `${hours} hour${hours !== 1 ? 's' : ''}`;
    } else if (days < 7) {
        timeString = `${days} day${days !== 1 ? 's' : ''}`;
    } else if (days < 30) {
        timeString = `${weeks} week${weeks !== 1 ? 's' : ''}`;
    } else if (days < 365) {
        timeString = `${months} month${months !== 1 ? 's' : ''}`;
    } else {
        timeString = `${years} year${years !== 1 ? 's' : ''}`;
    }

    return isFuture ? `in ${timeString}` : `${timeString} ago`;
}

/**
 * Format date for a specific timezone
 */
export function formatInTimezone(
    date: Date,
    timezone: string,
): {
    date: string;
    time: string;
    full: string;
} {
    try {
        const dateOptions: Intl.DateTimeFormatOptions = {
            timeZone: timezone,
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            weekday: 'short',
        };

        const timeOptions: Intl.DateTimeFormatOptions = {
            timeZone: timezone,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
        };

        const fullOptions: Intl.DateTimeFormatOptions = {
            timeZone: timezone,
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
            timeZoneName: 'short',
        };

        return {
            date: date.toLocaleDateString('en-US', dateOptions),
            time: date.toLocaleTimeString('en-US', timeOptions),
            full: date.toLocaleString('en-US', fullOptions),
        };
    } catch {
        return {
            date: 'Invalid timezone',
            time: 'Invalid timezone',
            full: 'Invalid timezone',
        };
    }
}

const INVALID: ConversionResult = {
    timestamp: 0,
    timestampMs: 0,
    iso: '',
    utc: '',
    local: '',
    relative: '',
    formatted: { date: '', time: '', full: '' },
    isValid: false,
    error: 'Invalid timestamp',
};

/**
 * Convert a point in time to all formats
 */
export function convertTimestamp(ms: number, timezone: string): ConversionResult {
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) return INVALID;

    const year = date.getUTCFullYear();
    return {
        timestamp: Math.floor(ms / 1000),
        timestampMs: ms,
        iso: date.toISOString(),
        utc: date.toUTCString(),
        local: date.toLocaleString(),
        relative: getRelativeTime(date),
        formatted: formatInTimezone(date, timezone),
        isValid: true,
        error: year < 1970 || year > 3000 ? `Date is outside the usual range (year ${year})` : undefined,
    };
}

/**
 * Parse a date string to timestamp
 */
export function parseDateString(dateString: string): { ms: number; isValid: boolean; error?: string } {
    try {
        const trimmed = dateString.trim();
        if (!trimmed) {
            return { ms: 0, isValid: false, error: 'Empty input' };
        }

        const date = new Date(trimmed);

        if (isNaN(date.getTime())) {
            return { ms: 0, isValid: false, error: 'Invalid date format' };
        }

        return { ms: date.getTime(), isValid: true };
    } catch {
        return { ms: 0, isValid: false, error: 'Failed to parse date' };
    }
}

/**
 * Format timestamp with thousands separators for readability
 */
export function formatTimestampDisplay(timestamp: number): string {
    return timestamp.toLocaleString('en-US');
}
