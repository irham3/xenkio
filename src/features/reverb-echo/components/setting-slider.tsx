'use client';

import { useId } from 'react';
import { Minus, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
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
    const labelId = useId();
    const { min, max, step, nudge } = LIMITS[name];
    const move = (delta: number) => onChange(clampSetting(name, value + delta));
    return (
        <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
                <span id={labelId} className="text-sm font-medium text-ink">
                    {label}
                </span>
                <output aria-labelledby={labelId} className="font-mono text-sm tabular-nums text-ink">
                    {format(value)}
                </output>
            </div>
            <div className="flex items-center gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="shrink-0"
                    aria-label={`Less ${label.toLowerCase()}`}
                    disabled={disabled || value <= min}
                    onClick={() => move(-nudge)}
                >
                    <Minus className="size-4" weight="bold" aria-hidden="true" />
                </Button>
                <Slider
                    aria-labelledby={labelId}
                    min={min}
                    max={max}
                    step={step}
                    value={[value]}
                    disabled={disabled}
                    onValueChange={([next]) => onChange(clampSetting(name, next))}
                />
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="shrink-0"
                    aria-label={`More ${label.toLowerCase()}`}
                    disabled={disabled || value >= max}
                    onClick={() => move(nudge)}
                >
                    <Plus className="size-4" weight="bold" aria-hidden="true" />
                </Button>
            </div>
            {hint && <p className="text-xs text-gray-600">{hint}</p>}
        </div>
    );
}
