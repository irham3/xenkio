'use client';

import { Minus, Plus } from '@phosphor-icons/react/dist/ssr';
import { Slider } from '@/components/ui/slider';
import { clampSetting, LIMITS, type NumberKey } from '../lib/settings';

interface SettingSliderProps {
    name: NumberKey;
    label: string;
    /** One short line on what it does. */
    hint?: string;
    value: number;
    format: (value: number) => string;
    onChange: (value: number) => void;
    disabled?: boolean;
}

/** A setting with a slider for big moves and − and + buttons for exact small ones. */
export function SettingSlider({ name, label, hint, value, format, onChange, disabled }: SettingSliderProps) {
    const { min, max, step, nudge } = LIMITS[name];
    const move = (delta: number) => onChange(clampSetting(name, value + delta));
    return (
        <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
                <span className="text-ink">{label}</span>
                <output aria-label={label} className="text-gray-600 tabular-nums">
                    {format(value)}
                </output>
            </div>
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    className="btn-secondary size-11 shrink-0 px-0"
                    aria-label={`Less ${label.toLowerCase()}`}
                    disabled={disabled || value <= min}
                    onClick={() => move(-nudge)}
                >
                    <Minus className="size-4" weight="bold" aria-hidden="true" />
                </button>
                <Slider
                    aria-label={label}
                    min={min}
                    max={max}
                    step={step}
                    value={[value]}
                    disabled={disabled}
                    onValueChange={([next]) => onChange(clampSetting(name, next))}
                />
                <button
                    type="button"
                    className="btn-secondary size-11 shrink-0 px-0"
                    aria-label={`More ${label.toLowerCase()}`}
                    disabled={disabled || value >= max}
                    onClick={() => move(nudge)}
                >
                    <Plus className="size-4" weight="bold" aria-hidden="true" />
                </button>
            </div>
            {hint && <p className="text-[0.9375rem] text-gray-600">{hint}</p>}
        </div>
    );
}
