'use client';

import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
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
            <p className="text-sm font-semibold text-ink">Effect</p>
            <div className="grid grid-cols-2 gap-2">
                {(['blur', 'pixelate'] as AnonymizationMode[]).map((m) => (
                    <button
                        key={m}
                        type="button"
                        aria-pressed={mode === m}
                        disabled={disabled}
                        onClick={() => onModeChange(m)}
                        className={cn(
                            'min-h-11 rounded-full px-4 text-sm font-medium transition-colors disabled:opacity-60',
                            mode === m ? 'bg-solid text-white' : 'bg-washi-deep text-ink hover:bg-primary-100',
                        )}
                    >
                        {m === 'blur' ? 'Blur' : 'Pixelate'}
                    </button>
                ))}
            </div>

            <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-600">Intensity</p>
                    <span className="text-sm font-semibold text-ink">{intensity}</span>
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
                <div className="flex justify-between text-xs text-gray-600">
                    <span>Subtle</span>
                    <span>Strong</span>
                </div>
            </div>
        </>
    );
}
