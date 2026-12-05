import { cn } from '@/lib/utils';

interface TimerPresetsProps {
    onSelect: (seconds: number) => void;
    currentDuration: number;
}

const PRESETS = [
    { label: '1m', seconds: 60 },
    { label: '3m', seconds: 180 },
    { label: '5m', seconds: 300 },
    { label: '10m', seconds: 600 },
    { label: '15m', seconds: 900 },
    { label: '30m', seconds: 1800 },
    { label: '45m', seconds: 2700 },
    { label: '1h', seconds: 3600 },
];

export function TimerPresets({ onSelect, currentDuration }: TimerPresetsProps) {
    return (
        <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
                <button
                    type="button"
                    key={preset.label}
                    onClick={() => onSelect(preset.seconds)}
                    aria-pressed={currentDuration === preset.seconds}
                    className={cn(
                        'min-h-11 min-w-11 px-4 py-2 rounded-full text-sm font-medium transition border',
                        currentDuration === preset.seconds
                            ? 'bg-primary-50 border-primary-200 text-primary-700 font-semibold'
                            : 'bg-surface border-gray-200 text-gray-600 hover:border-primary-200 hover:text-primary-600',
                    )}
                >
                    {preset.label}
                </button>
            ))}
        </div>
    );
}
