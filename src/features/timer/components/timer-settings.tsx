import { Clock, Calendar, Hash } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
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

    const tabClass = (active: boolean) =>
        cn(
            "flex-1 min-h-11 flex items-center justify-center gap-2 py-2 px-4 rounded-full text-sm font-medium transition",
            active ? "bg-ink text-white" : "text-gray-700 hover:text-ink"
        );

    return (
        <div className="space-y-6">
            <div className="flex p-1 bg-washi-deep rounded-full">
                <button
                    type="button"
                    onClick={() => onChange({ mode: 'countdown' })}
                    aria-pressed={config.mode === 'countdown'}
                    className={tabClass(config.mode === 'countdown')}
                >
                    <Clock className="w-4 h-4" weight="duotone" />
                    Countdown
                </button>
                <button
                    type="button"
                    onClick={selectDeadlineMode}
                    aria-pressed={config.mode === 'deadline'}
                    className={tabClass(config.mode === 'deadline')}
                >
                    <Calendar className="w-4 h-4" weight="duotone" />
                    By Target Time
                </button>
            </div>

            {config.mode === 'countdown' ? (
                <div className="grid grid-cols-3 gap-4">
                    {FIELDS.map(({ label, unit, max }) => (
                        <label key={label} className="block space-y-2">
                            <span className="text-xs font-semibold text-gray-500 ">{label}</span>
                            <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                max={max}
                                value={String(parts[label]).padStart(2, '0')}
                                onFocus={(e) => e.target.select()}
                                onChange={(e) => {
                                    const value = Math.min(max, Math.max(0, Math.floor(Number(e.target.value)) || 0));
                                    const total = config.duration + (value - parts[label]) * unit;
                                    onChange({ duration: Math.min(MAX_DURATION_SECONDS, total) });
                                }}
                                className="field text-center text-xl font-mono"
                            />
                        </label>
                    ))}
                </div>
            ) : (
                <div className="space-y-4">
                    <label className="block space-y-2">
                        <span className="text-xs font-semibold text-gray-500 ">Target date and time</span>
                        <input
                            type="datetime-local"
                            value={config.deadline}
                            onChange={(e) => onChange({ deadline: e.target.value })}
                            className="field text-center text-lg font-mono"
                        />
                    </label>
                    <p className="text-sm text-gray-400 ">
                        Counts down to a moment in the future, in your local time. Press Start to arm the alarm.
                    </p>
                </div>
            )}

            <label className="block space-y-2 pt-4 border-t border-gray-100">
                <span className="text-xs font-semibold text-gray-500 ">Timer Label (Optional)</span>
                <span className="relative block">
                    <input
                        type="text"
                        placeholder="Go home, Meeting, Pizza..."
                        value={config.label}
                        onChange={(e) => onChange({ label: e.target.value })}
                        className="field pl-10"
                    />
                    <Hash className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </span>
            </label>
        </div>
    );
}
