import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CaretDown, ArrowsLeftRight, ArrowsClockwise } from '@phosphor-icons/react/dist/ssr';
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
        <>
            {/* Timestamp Input */}
            <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                    <Label htmlFor="timestamp-input" className="text-sm font-semibold text-ink">
                        Unix timestamp
                    </Label>
                    <button
                        onClick={toggleUnit}
                        className="flex min-h-11 items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium"
                    >
                        <ArrowsLeftRight className="w-3 h-3" weight="bold" />
                        {options.unit === 'seconds' ? 'Seconds' : 'Milliseconds'}
                    </button>
                </div>
                <div className="relative">
                    <Input
                        id="timestamp-input"
                        type="text"
                        inputMode="numeric"
                        value={options.timestamp}
                        onChange={(e) => updateOption('timestamp', e.target.value.replace(/[^0-9.-]/g, ''))}
                        placeholder={options.unit === 'seconds' ? '1706620800' : '1706620800000'}
                        className="font-mono text-base pr-20 bg-gray-50 focus:bg-surface h-12"
                    />
                    <Button
                        size="sm"
                        onClick={setToNow}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 h-11 px-3 text-xs gap-1.5 bg-solid hover:bg-solid-hover"
                    >
                        Now
                    </Button>
                </div>
                {detectedUnit && <p className="text-xs text-gray-500">Read as {detectedUnit}</p>}
            </div>

            {/* Quick Timestamps */}
            <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">Quick select</Label>
                <div className="flex flex-wrap gap-2">
                    {QUICK_TIMESTAMPS.map((qt) => (
                        <button
                            key={qt.label}
                            onClick={() => setTimestamp(qt.getValue())}
                            className="px-3 min-h-11 py-1.5 text-xs font-medium bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-ink rounded-full border border-gray-200 transition"
                        >
                            {qt.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Timezone Select */}
            <div className="space-y-2 pt-4 border-t border-gray-100">
                <Label className="text-sm font-semibold text-ink flex items-center gap-2">Timezone</Label>
                <div className="relative">
                    <select
                        value={timezone}
                        aria-label="Timezone"
                        onChange={(e) => updateOption('timezone', e.target.value)}
                        className="w-full appearance-none bg-surface border border-gray-300 text-ink text-sm rounded-[0.875rem] focus:ring-primary-500 focus:border-primary-500 block p-3 pr-10 outline-none transition hover:bg-gray-100 cursor-pointer"
                    >
                        {timeZones.map((zone) => (
                            <option key={zone} value={zone}>
                                {zone === localZone ? `${zone} (local)` : zone}
                            </option>
                        ))}
                    </select>
                    <CaretDown
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
                        weight="bold"
                    />
                </div>
            </div>
        </>
    );
}

interface DateInputsProps {
    dateInput: string;
    onChange: (value: string) => void;
    onSetNow: () => void;
}

export function DateInputs({ dateInput, onChange, onSetNow }: DateInputsProps) {
    return (
        <>
            {/* Date Input */}
            <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                    <Label htmlFor="date-input" className="text-sm font-semibold text-ink">
                        Date & time
                    </Label>
                    <button
                        onClick={onSetNow}
                        className="flex min-h-11 items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium"
                    >
                        <ArrowsClockwise className="w-3 h-3" weight="bold" />
                        Set to now
                    </button>
                </div>
                <Input
                    id="date-input"
                    type="datetime-local"
                    step="1"
                    value={/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(dateInput) ? dateInput : ''}
                    onChange={(e) => onChange(e.target.value)}
                    className="bg-gray-50 focus:bg-surface h-12 text-base"
                />
                <p className="text-xs text-gray-500">
                    Times without a zone are read as local time; a date alone is read as UTC
                </p>
            </div>

            {/* Text Date Input */}
            <div className="space-y-2">
                <Label htmlFor="text-date-input" className="text-sm font-medium text-gray-700">
                    Or enter date string
                </Label>
                <Input
                    id="text-date-input"
                    type="text"
                    value={dateInput}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="2026-01-30T14:30:00Z"
                    className="font-mono text-sm bg-gray-50 focus:bg-surface"
                />
            </div>

            {/* Preset Dates */}
            <div className="space-y-2 pt-4 border-t border-gray-100">
                <Label className="text-sm font-medium text-gray-700">Common dates</Label>
                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={() => onChange('1970-01-01T00:00:00Z')}
                        className="min-h-11 px-3 py-2 text-xs font-medium bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-ink rounded-xl border border-gray-200 transition text-left"
                    >
                        <span className="block text-ink">Unix epoch</span>
                        <span className="text-gray-400">Jan 1, 1970</span>
                    </button>
                    <button
                        onClick={() => onChange('2000-01-01T00:00:00Z')}
                        className="min-h-11 px-3 py-2 text-xs font-medium bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-ink rounded-xl border border-gray-200 transition text-left"
                    >
                        <span className="block text-ink">Y2K</span>
                        <span className="text-gray-400">Jan 1, 2000</span>
                    </button>
                    <button
                        onClick={() => onChange('2038-01-19T03:14:07Z')}
                        className="min-h-11 px-3 py-2 text-xs font-medium bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-ink rounded-xl border border-gray-200 transition text-left"
                    >
                        <span className="block text-ink">Y2K38 problem</span>
                        <span className="text-gray-400">Jan 19, 2038</span>
                    </button>
                    <button
                        onClick={onSetNow}
                        className="px-3 py-2 text-xs font-medium bg-primary-50 hover:bg-primary-100 text-primary-600 hover:text-primary-700 rounded-xl border border-primary-200 transition text-left"
                    >
                        <span className="block">Current time</span>
                    </button>
                </div>
            </div>
        </>
    );
}
