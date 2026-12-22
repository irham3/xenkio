import { ResizeConfig, ImageFormat } from '../types';

const FORMATS: { value: ImageFormat; label: string }[] = [
    { value: 'png', label: 'PNG' },
    { value: 'jpeg', label: 'JPEG' },
    { value: 'webp', label: 'WebP' },
];
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';

interface ResizeControlsProps {
    config: ResizeConfig;
    onChange: (updates: Partial<ResizeConfig>) => void;
    onReset?: () => void;
    baseWidth?: number;
    disabled?: boolean;
}

export function ResizeControls({ config, onChange, onReset, baseWidth, disabled }: ResizeControlsProps) {
    const percentage = baseWidth ? Math.round((config.width / baseWidth) * 100) : 100;

    return (
        <div className="space-y-6">
            <div className="space-y-3">
                <div className="grid grid-cols-2 gap-4">
                    <label className="block space-y-1.5 font-medium text-ink">
                        Width (px)
                        <input
                            id="resize-width"
                            type="number"
                            min={1}
                            value={config.width || ''}
                            onChange={(e) => onChange({ width: Number(e.target.value) })}
                            disabled={disabled}
                            className="field font-normal"
                        />
                    </label>
                    <label className="block space-y-1.5 font-medium text-ink">
                        Height (px)
                        <input
                            id="resize-height"
                            type="number"
                            min={1}
                            value={config.height || ''}
                            onChange={(e) => onChange({ height: Number(e.target.value) })}
                            disabled={disabled}
                            className="field font-normal"
                        />
                    </label>
                </div>
                <label className="flex min-h-11 items-center gap-3 text-ink">
                    <Switch
                        checked={config.maintainAspectRatio}
                        onCheckedChange={(checked) => onChange({ maintainAspectRatio: checked })}
                        disabled={disabled}
                    />
                    Keep the aspect ratio
                </label>
                {onReset && (
                    <button type="button" onClick={onReset} className="link-action" disabled={disabled}>
                        Reset to the original size
                    </button>
                )}
            </div>

            <div className="space-y-2 border-t border-dashed border-gray-300 pt-5">
                <div className="flex justify-between gap-3 text-ink">
                    <span id="resize-percent-label" className="font-medium">
                        Quick resize
                    </span>
                    <span className="tabular-nums">{percentage}%</span>
                </div>
                <Slider
                    aria-labelledby="resize-percent-label"
                    min={1}
                    max={200}
                    value={[percentage]}
                    onValueChange={([v]) => {
                        if (!baseWidth) return;
                        const newScale = v / 100;
                        onChange({ width: Math.round(baseWidth * newScale) });
                    }}
                    disabled={disabled || !baseWidth || !config.maintainAspectRatio}
                />
                <p className="text-[0.9375rem] text-gray-600">
                    {config.maintainAspectRatio ? 'From 1% to 200%' : 'Keep the aspect ratio to use quick resize'}
                </p>
            </div>

            <div className="space-y-2 border-t border-dashed border-gray-300 pt-5">
                <label htmlFor="resize-format" className="block font-medium text-ink">
                    Format
                </label>
                <select
                    id="resize-format"
                    className="field"
                    value={config.format}
                    onChange={(e) => {
                        const match = FORMATS.find((f) => f.value === e.target.value);
                        if (match) onChange({ format: match.value });
                    }}
                    disabled={disabled}
                >
                    {FORMATS.map((f) => (
                        <option key={f.value} value={f.value}>
                            {f.label}
                        </option>
                    ))}
                </select>
            </div>

            {(config.format === 'jpeg' || config.format === 'webp') && (
                <div className="space-y-2">
                    <div className="flex justify-between gap-3 text-ink">
                        <span id="resize-quality-label" className="font-medium">
                            Quality
                        </span>
                        <span className="tabular-nums">{config.quality}%</span>
                    </div>
                    <Slider
                        aria-labelledby="resize-quality-label"
                        min={1}
                        max={100}
                        value={[config.quality]}
                        onValueChange={([v]) => onChange({ quality: v })}
                        disabled={disabled}
                    />
                </div>
            )}
        </div>
    );
}
