export type TimestampUnit = 'seconds' | 'milliseconds';

export type DetectedUnit = TimestampUnit | 'microseconds' | 'nanoseconds';

export interface TimestampOptions {
    timestamp: string;
    unit: TimestampUnit;
    /** Empty means the visitor's own time zone. */
    timezone: string;
}

export interface ConversionResult {
    timestamp: number;
    timestampMs: number;
    iso: string;
    utc: string;
    local: string;
    relative: string;
    formatted: {
        date: string;
        time: string;
        full: string;
    };
    isValid: boolean;
    error?: string;
}
