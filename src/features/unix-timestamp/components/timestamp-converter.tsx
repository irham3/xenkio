'use client';

import { useState, useMemo, useCallback } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices } from '@/components/tools/spread';
import { Worksheet } from '@/components/tools/worksheet';
import { useTimestampConverter } from '../hooks/use-timestamp-converter';
import { listTimeZones } from '../constants';
import { formatTimestampDisplay, parseDateString, parseTimestamp, toDateTimeLocal } from '../lib/timestamp-utils';
import type { TabMode } from '../types';
import { EpochStrip } from './epoch-strip';
import { DateInputs, TimestampInputs } from './input-sections';
import { DateResult, TimestampResult } from './result-sections';

export function TimestampConverter() {
    const { options, result, liveTimestamp, localZone, timezone, updateOption, setToNow, setTimestamp, toggleUnit } =
        useTimestampConverter();

    const [activeTab, setActiveTab] = useState<TabMode>('timestamp-to-date');

    // Date to timestamp state
    const [dateInput, setDateInput] = useState('');

    // Compute date result from input (using useMemo instead of useEffect + setState)
    const dateResult = useMemo(() => {
        if (!dateInput.trim()) {
            return null;
        }

        const parsed = parseDateString(dateInput);
        if (parsed.isValid) {
            return {
                timestamp: Math.floor(parsed.ms / 1000),
                timestampMs: parsed.ms,
                isValid: true,
            };
        } else {
            return {
                timestamp: 0,
                timestampMs: 0,
                isValid: false,
                error: parsed.error,
            };
        }
    }, [dateInput]);

    const handleSetNowDate = useCallback(() => {
        setDateInput(toDateTimeLocal(new Date()));
    }, []);

    const timeZones = useMemo(() => listTimeZones(localZone), [localZone]);
    const detectedUnit = parseTimestamp(options.timestamp)?.unit;

    const chosen =
        activeTab === 'timestamp-to-date'
            ? result?.isValid
                ? result.timestamp
                : null
            : dateResult?.isValid
              ? dateResult.timestamp
              : null;

    return (
        <Worksheet
            aside={
                activeTab === 'timestamp-to-date' ? (
                    <TimestampResult result={result} timezone={timezone} />
                ) : (
                    <DateResult dateResult={dateResult} />
                )
            }
        >
            <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2">
                <div>
                    <p className="text-gray-600">Seconds since 1970, right now</p>
                    <p className="font-mono text-4xl font-semibold text-ink tabular-nums">
                        {liveTimestamp ? formatTimestampDisplay(liveTimestamp) : '...'}
                    </p>
                </div>
                <CopyButton value={liveTimestamp ? String(liveTimestamp) : ''} />
            </div>
            <Choices
                legend="Direction"
                name="timestamp-direction"
                value={activeTab}
                options={[
                    { value: 'timestamp-to-date', label: 'Timestamp to date' },
                    { value: 'date-to-timestamp', label: 'Date to timestamp' },
                ]}
                onChange={setActiveTab}
            />
            {activeTab === 'timestamp-to-date' ? (
                <TimestampInputs
                    options={options}
                    localZone={localZone}
                    timezone={timezone}
                    updateOption={updateOption}
                    setToNow={setToNow}
                    setTimestamp={setTimestamp}
                    toggleUnit={toggleUnit}
                    detectedUnit={detectedUnit}
                    timeZones={timeZones}
                />
            ) : (
                <DateInputs dateInput={dateInput} onChange={setDateInput} onSetNow={handleSetNowDate} />
            )}
            <EpochStrip live={liveTimestamp} chosen={chosen} />
        </Worksheet>
    );
}
