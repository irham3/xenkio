'use client';

import { Slider } from '@/components/ui/slider';
import {
    DEFAULT_RATE,
    DEFAULT_PITCH,
    MIN_RATE,
    MAX_RATE,
    RATE_STEP,
    MIN_PITCH,
    MAX_PITCH,
    PITCH_STEP,
} from '../constants';

interface SpeechSettingsProps {
    rate: number;
    pitch: number;
    onRateChange: (value: number) => void;
    /** Left out for engines that cannot change pitch. */
    onPitchChange?: (value: number) => void;
    disabled?: boolean;
}

export function SpeechSettings({ rate, pitch, onRateChange, onPitchChange, disabled }: SpeechSettingsProps) {
    return (
        <div className="space-y-5">
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-ink">Speed</label>
                    <span className="font-mono text-sm text-gray-600">{rate.toFixed(1)}x</span>
                </div>
                <Slider
                    aria-label="Speed"
                    value={[rate]}
                    onValueChange={([v]) => onRateChange(v)}
                    min={MIN_RATE}
                    max={MAX_RATE}
                    step={RATE_STEP}
                    disabled={disabled}
                />
                <div className="flex items-center justify-between text-xs text-gray-600">
                    <span>Slow</span>
                    <button
                        type="button"
                        className="min-h-11 rounded-full px-3 font-medium text-brand hover:bg-washi-deep"
                        onClick={() => onRateChange(DEFAULT_RATE)}
                    >
                        Reset
                    </button>
                    <span>Fast</span>
                </div>
            </div>

            {onPitchChange && (
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <label className="text-sm font-medium text-ink">Pitch</label>
                        <span className="font-mono text-sm text-gray-600">{pitch.toFixed(1)}</span>
                    </div>
                    <Slider
                        aria-label="Pitch"
                        value={[pitch]}
                        onValueChange={([v]) => onPitchChange(v)}
                        min={MIN_PITCH}
                        max={MAX_PITCH}
                        step={PITCH_STEP}
                        disabled={disabled}
                    />
                    <div className="flex items-center justify-between text-xs text-gray-600">
                        <span>Low</span>
                        <button
                            type="button"
                            className="min-h-11 rounded-full px-3 font-medium text-brand hover:bg-washi-deep"
                            onClick={() => onPitchChange(DEFAULT_PITCH)}
                        >
                            Reset
                        </button>
                        <span>High</span>
                    </div>
                </div>
            )}
        </div>
    );
}
