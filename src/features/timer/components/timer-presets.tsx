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
        <div className="flex flex-wrap items-center gap-x-4">
            <span className="text-gray-600">Quick presets</span>
            {PRESETS.map((preset) => (
                <button
                    type="button"
                    key={preset.label}
                    onClick={() => onSelect(preset.seconds)}
                    aria-pressed={currentDuration === preset.seconds}
                    className={`link-action min-w-11 ${currentDuration === preset.seconds ? 'font-bold' : ''}`}
                >
                    {preset.label}
                </button>
            ))}
        </div>
    );
}
