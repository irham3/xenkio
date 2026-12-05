import { useState, useCallback, useMemo, useSyncExternalStore } from 'react';
import { TimestampOptions, ConversionResult, TimestampUnit } from '../types';
import { convertTimestamp, fromMilliseconds, parseTimestamp } from '../lib/timestamp-utils';
import { DEFAULT_OPTIONS } from '../constants';

const subscribeClock = (onTick: () => void) => {
    const interval = setInterval(onTick, 1000);
    return () => clearInterval(interval);
};
const currentSecond = () => Math.floor(Date.now() / 1000);
const localTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function useTimestampConverter() {
    const [options, setOptions] = useState<TimestampOptions>(DEFAULT_OPTIONS);

    // The server snapshots keep the static render free of the build machine's clock and zone.
    const liveTimestamp = useSyncExternalStore(subscribeClock, currentSecond, () => 0);
    const localZone = useSyncExternalStore(subscribeClock, localTimeZone, () => 'UTC');
    const timezone = options.timezone || localZone;

    const result: ConversionResult | null = useMemo(() => {
        if (!options.timestamp.trim()) {
            return null;
        }

        const parsed = parseTimestamp(options.timestamp);
        if (!parsed) {
            return {
                timestamp: 0,
                timestampMs: 0,
                iso: '',
                utc: '',
                local: '',
                relative: '',
                formatted: { date: '', time: '', full: '' },
                isValid: false,
                error: 'Invalid timestamp format. Enter a valid number.',
            };
        }

        return convertTimestamp(parsed.ms, timezone);
    }, [options.timestamp, timezone]);

    const updateOption = useCallback(<K extends keyof TimestampOptions>(key: K, value: TimestampOptions[K]) => {
        setOptions((prev) => ({ ...prev, [key]: value }));
    }, []);

    const setTime = useCallback(
        (ms: number) => {
            updateOption('timestamp', String(fromMilliseconds(ms, options.unit)));
        },
        [options.unit, updateOption],
    );

    const setToNow = useCallback(() => setTime(Date.now()), [setTime]);

    const setTimestamp = useCallback((seconds: number) => setTime(seconds * 1000), [setTime]);

    const toggleUnit = useCallback(() => {
        setOptions((prev) => {
            const unit: TimestampUnit = prev.unit === 'seconds' ? 'milliseconds' : 'seconds';
            const parsed = parseTimestamp(prev.timestamp);
            return {
                ...prev,
                unit,
                timestamp: parsed ? String(fromMilliseconds(parsed.ms, unit)) : prev.timestamp,
            };
        });
    }, []);

    return {
        options,
        result,
        liveTimestamp,
        localZone,
        timezone,
        updateOption,
        setToNow,
        setTimestamp,
        toggleUnit,
    };
}
