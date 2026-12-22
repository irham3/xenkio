import { Blank, BlankSelect, Sentence } from '@/components/tools/worksheet';
import type { useTimestampConverter } from '../hooks/use-timestamp-converter';
import { QUICK_TIMESTAMPS } from '../constants';
import type { DetectedUnit } from '../types';

type TimestampInputsProps = Pick<
    ReturnType<typeof useTimestampConverter>,
    'options' | 'localZone' | 'timezone' | 'updateOption' | 'setToNow' | 'setTimestamp' | 'toggleUnit'
> & {
    detectedUnit: DetectedUnit | undefined;
    timeZones: string[];
};

export function TimestampInputs({
    options,
    localZone,
    timezone,
    updateOption,
    setToNow,
    setTimestamp,
    toggleUnit,
    detectedUnit,
    timeZones,
}: TimestampInputsProps) {
    return (
        <div>
            <Sentence>
                The timestamp{' '}
                <Blank
                    id="timestamp-input"
                    aria-label="Unix timestamp"
                    inputMode="numeric"
                    value={options.timestamp}
                    onChange={(value) => updateOption('timestamp', value.replace(/[^0-9.-]/g, ''))}
                    placeholder="?"
                />{' '}
                read in{' '}
                <BlankSelect
                    aria-label="Timezone"
                    value={timezone}
                    onChange={(event) => updateOption('timezone', event.target.value)}
                >
                    {timeZones.map((zone) => (
                        <option key={zone} value={zone}>
                            {zone === localZone ? `${zone} (local)` : zone}
                        </option>
                    ))}
                </BlankSelect>
            </Sentence>
            <div className="flex flex-wrap items-center gap-x-5">
                <button type="button" onClick={setToNow} className="btn-secondary">
                    Now
                </button>
                <button type="button" onClick={toggleUnit} className="link-action">
                    Unit: {options.unit === 'seconds' ? 'seconds' : 'milliseconds'}
                </button>
                {detectedUnit && <span className="text-gray-600">Read as {detectedUnit}</span>}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-5">
                <span className="text-gray-600">Jump to</span>
                {QUICK_TIMESTAMPS.map((quick) => (
                    <button
                        key={quick.label}
                        type="button"
                        onClick={() => setTimestamp(quick.getValue())}
                        className="link-action"
                    >
                        {quick.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

interface DateInputsProps {
    dateInput: string;
    onChange: (value: string) => void;
    onSetNow: () => void;
}

const COMMON_DATES = [
    { label: 'Unix epoch', value: '1970-01-01T00:00:00Z' },
    { label: 'Y2K', value: '2000-01-01T00:00:00Z' },
    { label: 'Y2K38 problem', value: '2038-01-19T03:14:07Z' },
];

export function DateInputs({ dateInput, onChange, onSetNow }: DateInputsProps) {
    return (
        <div>
            <Sentence>
                The moment{' '}
                <Blank
                    id="date-input"
                    aria-label="Date and time"
                    type="datetime-local"
                    step="1"
                    className="w-[13.5em]!"
                    value={/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(dateInput) ? dateInput : ''}
                    onChange={onChange}
                />
            </Sentence>
            <label htmlFor="text-date-input" className="mt-2 block font-medium text-ink">
                Or type a date string
            </label>
            <input
                id="text-date-input"
                type="text"
                value={dateInput}
                onChange={(event) => onChange(event.target.value)}
                placeholder="2026-01-30T14:30:00Z"
                className="field mt-1 max-w-sm font-mono placeholder:text-gray-600"
            />
            <p className="mt-1 text-gray-600">
                Times without a zone are read as local time; a date alone is read as UTC
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5">
                <button type="button" onClick={onSetNow} className="btn-secondary">
                    Set to now
                </button>
                {COMMON_DATES.map((date) => (
                    <button key={date.label} type="button" onClick={() => onChange(date.value)} className="link-action">
                        {date.label}
                    </button>
                ))}
            </div>
        </div>
    );
}
