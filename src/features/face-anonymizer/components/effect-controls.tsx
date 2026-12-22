'use client';

import { Slider } from '@/components/ui/slider';
import { Choices } from '@/components/tools/spread';
import { MAX_BLUR_INTENSITY, MAX_PIXELATE_INTENSITY, MIN_INTENSITY } from '../constants';
import type { AnonymizationMode } from '../types';

interface EffectControlsProps {
    mode: AnonymizationMode;
    intensity: number;
    onModeChange: (mode: AnonymizationMode) => void;
    onIntensityChange: (intensity: number) => void;
    disabled?: boolean;
}

export function EffectControls({ mode, intensity, onModeChange, onIntensityChange, disabled }: EffectControlsProps) {
    return (
        <>
            <fieldset disabled={disabled}>
                <Choices
                    showLegend
                    legend="Effect"
                    name="anonymize-effect"
                    value={mode}
                    options={[
                        { value: 'blur', label: 'Blur' },
                        { value: 'pixelate', label: 'Pixelate' },
                    ]}
                    onChange={onModeChange}
                />
            </fieldset>

            <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 text-ink">
                    <p className="font-medium">Intensity</p>
                    <span className="tabular-nums">{intensity}</span>
                </div>
                <Slider
                    aria-label="Intensity"
                    min={MIN_INTENSITY}
                    max={mode === 'blur' ? MAX_BLUR_INTENSITY : MAX_PIXELATE_INTENSITY}
                    step={1}
                    disabled={disabled}
                    value={[intensity]}
                    onValueChange={([value]) => onIntensityChange(value)}
                />
                <div className="flex justify-between text-[0.9375rem] text-gray-600">
                    <span>Subtle</span>
                    <span>Strong</span>
                </div>
            </div>
        </>
    );
}
