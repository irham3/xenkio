import { Receipt } from '@/components/tools/worksheet';
import { formatTimestampDisplay } from '../lib/timestamp-utils';
import type { ConversionResult, DateConversionResult } from '../types';
import { CopyValue } from './copy-value';

interface TimestampResultProps {
    result: ConversionResult | null;
    timezone: string;
}

export function TimestampResult({ result, timezone }: TimestampResultProps) {
    if (!result?.isValid) {
        return (
            <Receipt label={result ? 'Invalid timestamp' : 'The date'} value="?">
                <p role={result ? 'alert' : undefined}>{result ? result.error : 'Converted formats appear here'}</p>
            </Receipt>
        );
    }

    return (
        <Receipt
            label="Converted date and time"
            value={result.formatted.date}
            rows={[
                { label: 'Time', value: result.formatted.time },
                { label: 'Relative', value: result.relative },
                { label: 'Seconds', value: <CopyValue value={String(result.timestamp)} /> },
                { label: 'Milliseconds', value: <CopyValue value={String(result.timestampMs)} /> },
                { label: 'ISO 8601', value: <CopyValue value={result.iso} /> },
                { label: 'UTC string', value: <CopyValue value={result.utc} /> },
                { label: timezone, value: <CopyValue value={result.formatted.full} /> },
            ]}
        >
            {result.error && <p className="bg-[#ffe08a] px-3 py-2">{result.error}</p>}
        </Receipt>
    );
}

export function DateResult({ dateResult }: { dateResult: DateConversionResult | null }) {
    if (!dateResult?.isValid) {
        return (
            <Receipt label={dateResult ? 'Invalid date' : 'Unix timestamp'} value="?">
                <p role={dateResult ? 'alert' : undefined}>
                    {dateResult ? dateResult.error : 'The Unix timestamp appears here'}
                </p>
            </Receipt>
        );
    }

    return (
        <Receipt
            label="Unix timestamp, seconds since the epoch"
            value={formatTimestampDisplay(dateResult.timestamp)}
            rows={[
                { label: 'Seconds', value: <CopyValue value={String(dateResult.timestamp)} /> },
                { label: 'Milliseconds', value: <CopyValue value={String(dateResult.timestampMs)} /> },
            ]}
        />
    );
}
