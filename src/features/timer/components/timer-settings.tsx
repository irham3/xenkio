import { Choices } from '@/components/tools/spread';
import { MAX_DURATION_SECONDS } from '../lib/storage';
import type { TimerConfig } from '../types';

interface TimerSettingsProps {
    config: TimerConfig;
    onChange: (config: Partial<TimerConfig>) => void;
}

const FIELDS = [
    { label: 'Hours', unit: 3600, max: 99 },
    { label: 'Minutes', unit: 60, max: 999 },
    { label: 'Seconds', unit: 1, max: 999 },
] as const;

/** Value for a `datetime-local` input, in the user's time zone. */
function toLocalInputValue(date: Date): string {
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function TimerSettings({ config, onChange }: TimerSettingsProps) {
    const parts = {
        Hours: Math.floor(config.duration / 3600),
        Minutes: Math.floor((config.duration % 3600) / 60),
        Seconds: config.duration % 60,
    };

    const selectDeadlineMode = () => {
        const isFuture = new Date(config.deadline).getTime() > Date.now();
        onChange({
            mode: 'deadline',
            deadline: isFuture ? config.deadline : toLocalInputValue(new Date(Date.now() + 5 * 60 * 1000)),
        });
    };

    return (
        <div className="space-y-3">
            <Choices
                legend="Timer mode"
                name="timer-mode"
                value={config.mode}
                options={[
                    { value: 'countdown', label: 'Countdown' },
                    { value: 'deadline', label: 'By target time' },
                ]}
                onChange={(mode) => (mode === 'deadline' ? selectDeadlineMode() : onChange({ mode }))}
            />

            <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                {config.mode === 'countdown' ? (
                    <div className="grid grid-cols-3 gap-3">
                        {FIELDS.map(({ label, unit, max }) => (
                            <label key={label} className="block w-24">
                                <span className="block font-medium text-ink">{label}</span>
                                <input
                                    type="number"
                                    inputMode="numeric"
                                    min="0"
                                    max={max}
                                    value={String(parts[label]).padStart(2, '0')}
                                    onFocus={(e) => e.target.select()}
                                    onChange={(e) => {
                                        const value = Math.min(
                                            max,
                                            Math.max(0, Math.floor(Number(e.target.value)) || 0),
                                        );
                                        const total = config.duration + (value - parts[label]) * unit;
                                        onChange({ duration: Math.min(MAX_DURATION_SECONDS, total) });
                                    }}
                                    className="field mt-1 font-mono text-xl"
                                />
                            </label>
                        ))}
                    </div>
                ) : (
                    <label className="block">
                        <span className="block font-medium text-ink">Target date and time</span>
                        <input
                            type="datetime-local"
                            value={config.deadline}
                            onChange={(e) => onChange({ deadline: e.target.value })}
                            className="field mt-1 font-mono text-lg"
                        />
                    </label>
                )}

                <label className="block min-w-56 flex-1">
                    <span className="block font-medium text-ink">Timer label (optional)</span>
                    <input
                        type="text"
                        placeholder="Go home, Meeting, Pizza..."
                        value={config.label}
                        onChange={(e) => onChange({ label: e.target.value })}
                        className="field mt-1 placeholder:text-gray-600"
                    />
                </label>
            </div>
            {config.mode === 'deadline' && (
                <p className="text-gray-600">Uses your local time; press Start to arm the alarm</p>
            )}
        </div>
    );
}
