'use client';

import { useId } from 'react';
import { Minus, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { ChoiceCard } from '@/features/audio-editor/components/choice-card';
import { cn } from '@/lib/utils';
import { COLORS, LOOKS, PLACEMENTS, SIZE_LIMITS, type CaptionStyle } from '../lib/style';

interface StyleControlsProps {
    style: CaptionStyle;
    onChange: (patch: Partial<CaptionStyle>) => void;
}

const clampSize = (value: number) =>
    Math.min(SIZE_LIMITS.max, Math.max(SIZE_LIMITS.min, Math.round(value / SIZE_LIMITS.step) * SIZE_LIMITS.step));

/** Look, size, position and colour of the captions. */
export function StyleControls({ style, onChange }: StyleControlsProps) {
    const sizeLabel = useId();
    return (
        <div className="space-y-5">
            <fieldset>
                <legend className="mb-2 text-sm font-semibold text-ink">Look</legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {LOOKS.map((look) => (
                        <ChoiceCard
                            key={look.id}
                            name="caption-look"
                            checked={style.look === look.id}
                            onSelect={() => onChange({ look: look.id })}
                            title={look.label}
                            detail={look.hint}
                            numeric={false}
                        />
                    ))}
                </div>
            </fieldset>

            <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                    <span id={sizeLabel} className="text-sm font-semibold text-ink">
                        Text size
                    </span>
                    <output className="font-mono text-sm tabular-nums text-ink" aria-live="off">
                        {style.size.toFixed(1)}% of height
                    </output>
                </div>
                <div className="flex items-center gap-3">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-11 shrink-0"
                        onClick={() => onChange({ size: clampSize(style.size - SIZE_LIMITS.step) })}
                        aria-label="Smaller text"
                    >
                        <Minus className="size-4" weight="bold" aria-hidden="true" />
                    </Button>
                    <Slider
                        min={SIZE_LIMITS.min}
                        max={SIZE_LIMITS.max}
                        step={SIZE_LIMITS.step}
                        value={[style.size]}
                        onValueChange={([value]) => onChange({ size: clampSize(value) })}
                        aria-labelledby={sizeLabel}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-11 shrink-0"
                        onClick={() => onChange({ size: clampSize(style.size + SIZE_LIMITS.step) })}
                        aria-label="Bigger text"
                    >
                        <Plus className="size-4" weight="bold" aria-hidden="true" />
                    </Button>
                </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
                <fieldset>
                    <legend className="mb-2 text-sm font-semibold text-ink">Position</legend>
                    <div className="grid grid-cols-3 gap-2">
                        {PLACEMENTS.map((placement) => (
                            <label
                                key={placement.id}
                                className={cn(
                                    'flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-2 text-sm font-medium text-ink transition-colors',
                                    'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                                    style.placement === placement.id
                                        ? 'border-ink bg-washi-deep'
                                        : 'border-gray-300 bg-surface hover:bg-washi-deep',
                                )}
                            >
                                <input
                                    type="radio"
                                    name="caption-position"
                                    className="sr-only"
                                    checked={style.placement === placement.id}
                                    onChange={() => onChange({ placement: placement.id })}
                                />
                                {placement.label}
                            </label>
                        ))}
                    </div>
                </fieldset>

                <fieldset>
                    <legend className="mb-2 text-sm font-semibold text-ink">Text colour</legend>
                    <div className="flex gap-2">
                        {COLORS.map((color) => (
                            <label
                                key={color.value}
                                className={cn(
                                    'flex min-h-11 flex-1 cursor-pointer items-center gap-2 rounded-lg border px-2.5 text-sm font-medium text-ink transition-colors',
                                    'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                                    style.color === color.value
                                        ? 'border-ink bg-washi-deep'
                                        : 'border-gray-300 bg-surface hover:bg-washi-deep',
                                )}
                            >
                                <input
                                    type="radio"
                                    name="caption-color"
                                    className="sr-only"
                                    checked={style.color === color.value}
                                    onChange={() => onChange({ color: color.value })}
                                />
                                <span
                                    aria-hidden="true"
                                    className="size-4 shrink-0 rounded-full border border-gray-400"
                                    style={{ background: color.value }}
                                />
                                {color.label}
                            </label>
                        ))}
                    </div>
                </fieldset>
            </div>
        </div>
    );
}
