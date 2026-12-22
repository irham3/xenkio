'use client';
import { CaretDown } from '@phosphor-icons/react/dist/ssr';

import { useState } from 'react';
import { CarouselConfig, INSTAGRAM_SIZES, CarouselLayout, CarouselSize } from '../types';
import { MAX_SLIDES } from '../lib/carousel-utils';
import { Choices } from '@/components/tools/spread';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

interface CarouselGeneratorFormProps {
    config: CarouselConfig;
    onChange: (updates: Partial<CarouselConfig>) => void;
}

const SIZES: CarouselSize[] = ['1080x1080', '1080x1350', '1080x566'];
const LAYOUTS: CarouselLayout[] = ['grid', 'split', 'collage', 'freeform'];
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export function CarouselGeneratorForm({ config, onChange }: CarouselGeneratorFormProps) {
    // Free-typed hex value; only valid colors reach the config (canvas ignores invalid ones)
    const [hexDraft, setHexDraft] = useState<string | null>(null);
    const isGrid = config.layout === 'grid';

    return (
        <div className="space-y-6">
            <div className="space-y-6">
                <Choices
                    showLegend
                    legend="Canvas format"
                    name="carousel-size"
                    value={config.size}
                    options={SIZES.map((key) => ({
                        value: key,
                        label: `${INSTAGRAM_SIZES[key].label.split(' ')[0]} ${key}`,
                    }))}
                    onChange={(size) => onChange({ size })}
                />

                {/* Layout Mode */}
                <div className="space-y-3">
                    <Label htmlFor="layout-mode-select" className="text-base font-medium text-ink">
                        Layout style
                    </Label>
                    <div className="relative">
                        <select
                            id="layout-mode-select"
                            className="field min-h-11 cursor-pointer appearance-none pr-9"
                            value={config.layout}
                            onChange={(e) => {
                                const layout = LAYOUTS.find((l) => l === e.target.value);
                                if (layout) onChange({ layout });
                            }}
                        >
                            <option value="grid">Grid (auto-place)</option>
                            <option value="split">Panorama (across slides)</option>
                            <option value="collage">Collage (layered)</option>
                            <option value="freeform">Freeform (manual)</option>
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50">
                            <CaretDown className="size-3.5" weight="bold" aria-hidden="true" />
                        </div>
                    </div>
                    {(config.layout === 'grid' || config.layout === 'split') && (
                        <p className="leading-relaxed text-gray-600">
                            {config.layout === 'grid'
                                ? 'One image per slide, fitted and centered'
                                : 'The first image stretches across all slides'}
                        </p>
                    )}
                </div>

                {/* Background Color */}
                <div className="space-y-3">
                    <Label htmlFor="bg-color-hex" className="text-base font-medium text-ink">
                        Background
                    </Label>
                    <div className="flex items-center gap-2">
                        <div className="relative group shrink-0">
                            <input
                                id="bg-color"
                                type="color"
                                aria-label="Background color picker"
                                value={config.backgroundColor.toLowerCase()}
                                onChange={(e) => onChange({ backgroundColor: e.target.value })}
                                className="w-10 h-10 p-0 border-0 rounded-lg cursor-pointer overflow-hidden appearance-none bg-transparent shadow-soft"
                            />
                            <div className="absolute inset-0 rounded-lg ring-1 ring-inset ring-black/5 pointer-events-none" />
                        </div>
                        <Input
                            id="bg-color-hex"
                            type="text"
                            value={hexDraft ?? config.backgroundColor}
                            onChange={(e) => {
                                const value = e.target.value.trim();
                                setHexDraft(value);
                                if (HEX_COLOR.test(value)) onChange({ backgroundColor: value });
                            }}
                            onBlur={() => setHexDraft(null)}
                            aria-invalid={hexDraft !== null && !HEX_COLOR.test(hexDraft)}
                            maxLength={7}
                            className="flex-1 font-mono bg-transparent border-none focus-visible:ring-0 h-9 text-gray-700 rounded-md shadow-soft"
                            placeholder="#FFFFFF"
                        />
                    </div>
                </div>

                {/* Slide Count control */}
                <div className="space-y-4 border-t border-dashed border-gray-300 pt-4">
                    <div className="flex justify-between items-center">
                        <Label className="text-base font-medium text-ink">Canvas length</Label>
                        <div className="flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="size-11 p-0 text-lg text-ink"
                                aria-label="Remove a slide"
                                disabled={isGrid}
                                onClick={() => onChange({ slideCount: Math.max(1, config.slideCount - 1) })}
                            >
                                -
                            </Button>
                            <span className="w-10 text-center font-semibold text-ink tabular-nums">
                                {config.slideCount}
                            </span>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="size-11 p-0 text-lg text-ink"
                                aria-label="Add a slide"
                                disabled={isGrid}
                                onClick={() => onChange({ slideCount: Math.min(MAX_SLIDES, config.slideCount + 1) })}
                            >
                                +
                            </Button>
                        </div>
                    </div>

                    {isGrid && (
                        <>
                            <div className="flex justify-between items-center">
                                <Label id="slide-gap-input-label" className="text-base font-medium text-ink">
                                    Image padding
                                </Label>
                                <span className="text-ink tabular-nums">{config.gap}px</span>
                            </div>
                            <Slider
                                aria-labelledby="slide-gap-input-label"
                                min={0}
                                max={100}
                                step={10}
                                value={[config.gap]}
                                onValueChange={([v]) => onChange({ gap: v })}
                            />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
