'use client';

import { Minus, Plus } from '@phosphor-icons/react/dist/ssr';
import { Slider } from '@/components/ui/slider';
import { Choices } from '@/components/tools/spread';
import { COLORS, LOOKS, PLACEMENTS, SIZE_LIMITS, type CaptionStyle } from '../lib/style';

interface StyleControlsProps {
    style: CaptionStyle;
    onChange: (patch: Partial<CaptionStyle>) => void;
}

const clampSize = (value: number) =>
    Math.min(SIZE_LIMITS.max, Math.max(SIZE_LIMITS.min, Math.round(value / SIZE_LIMITS.step) * SIZE_LIMITS.step));

/** Look, size, position and colour of the captions. */
export function StyleControls({ style, onChange }: StyleControlsProps) {
    return (
        <div className="space-y-5">
            <div>
                <Choices
                    legend="Look"
                    showLegend
                    name="caption-look"
                    value={style.look}
                    onChange={(look) => onChange({ look })}
                    options={LOOKS.map((look) => ({ value: look.id, label: look.label }))}
                />
                <p className="text-[0.9375rem] text-gray-600">{LOOKS.find((look) => look.id === style.look)?.hint}</p>
            </div>

            <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                    <span className="text-ink">Text size</span>
                    <output className="tabular-nums text-gray-600" aria-live="off">
                        {style.size.toFixed(1)}% of height
                    </output>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        className="btn-secondary size-11 shrink-0 px-0"
                        onClick={() => onChange({ size: clampSize(style.size - SIZE_LIMITS.step) })}
                        aria-label="Smaller text"
                    >
                        <Minus className="size-4" weight="bold" aria-hidden="true" />
                    </button>
                    <Slider
                        min={SIZE_LIMITS.min}
                        max={SIZE_LIMITS.max}
                        step={SIZE_LIMITS.step}
                        value={[style.size]}
                        onValueChange={([value]) => onChange({ size: clampSize(value) })}
                        aria-label="Text size"
                    />
                    <button
                        type="button"
                        className="btn-secondary size-11 shrink-0 px-0"
                        onClick={() => onChange({ size: clampSize(style.size + SIZE_LIMITS.step) })}
                        aria-label="Bigger text"
                    >
                        <Plus className="size-4" weight="bold" aria-hidden="true" />
                    </button>
                </div>
            </div>

            <Choices
                legend="Position"
                showLegend
                name="caption-position"
                value={style.placement}
                onChange={(placement) => onChange({ placement })}
                options={PLACEMENTS.map((placement) => ({ value: placement.id, label: placement.label }))}
            />
            <Choices
                legend="Text colour"
                showLegend
                name="caption-color"
                value={style.color}
                onChange={(color) => onChange({ color })}
                options={COLORS.map((color) => ({
                    value: color.value,
                    label: (
                        <span className="flex items-center gap-2">
                            <span
                                aria-hidden="true"
                                className="size-4 shrink-0 border border-gray-400"
                                style={{ background: color.value }}
                            />
                            {color.label}
                        </span>
                    ),
                }))}
            />
        </div>
    );
}
