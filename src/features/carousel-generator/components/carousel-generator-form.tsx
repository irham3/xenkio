'use client';

import { useState } from 'react';
import { CarouselConfig, INSTAGRAM_SIZES, CarouselLayout, CarouselSize } from '../types';
import { MAX_SLIDES } from '../lib/carousel-utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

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
        <div className="space-y-8">
            <div className="space-y-6">
                {/* Size Selection */}
                <div className="space-y-3">
                    <Label className="text-xs font-semibold text-gray-600">Canvas format</Label>
                    <div className="grid grid-cols-3 gap-2">
                        {SIZES.map((key) => (
                            <button
                                key={key}
                                type="button"
                                aria-pressed={config.size === key}
                                onClick={() => onChange({ size: key })}
                                className={`
                    flex flex-col items-center justify-center p-3 rounded-xl border transition-colors
                    ${
                        config.size === key
                            ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm ring-1 ring-primary-200'
                            : 'border-gray-200 bg-surface hover:border-primary-300 hover:bg-gray-50 text-gray-600'
                    }
                `}
                            >
                                <span className="font-semibold text-sm">
                                    {INSTAGRAM_SIZES[key].label.split(' ')[0]}
                                </span>
                                <span className="text-xs opacity-80 mt-1 font-medium">{key}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Layout Mode */}
                <div className="space-y-3">
                    <Label htmlFor="layout-mode-select" className="text-xs font-semibold text-gray-600">
                        Layout style
                    </Label>
                    <div className="relative">
                        <select
                            id="layout-mode-select"
                            className="field appearance-none cursor-pointer pr-9 text-sm"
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
                            <svg
                                width="10"
                                height="6"
                                viewBox="0 0 10 6"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <path
                                    d="M1 1L5 5L9 1"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </div>
                    </div>
                    {(config.layout === 'grid' || config.layout === 'split') && (
                        <p className="text-xs text-gray-600 leading-relaxed px-1">
                            {config.layout === 'grid'
                                ? 'One image per slide, fitted and centered'
                                : 'The first image stretches across all slides'}
                        </p>
                    )}
                </div>

                {/* Background Color */}
                <div className="space-y-3">
                    <Label htmlFor="bg-color-hex" className="text-xs font-semibold text-gray-600">
                        Background
                    </Label>
                    <div className="flex gap-2 items-center p-2 rounded-xl border border-gray-200 bg-gray-50/50">
                        <div className="relative group shrink-0">
                            <input
                                id="bg-color"
                                type="color"
                                aria-label="Background color picker"
                                value={config.backgroundColor.toLowerCase()}
                                onChange={(e) => onChange({ backgroundColor: e.target.value })}
                                className="w-10 h-10 p-0 border-0 rounded-lg cursor-pointer overflow-hidden appearance-none bg-transparent shadow-sm"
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
                            className="flex-1 font-mono bg-transparent border-none focus-visible:ring-0 h-9 text-gray-700 rounded-md shadow-sm"
                            placeholder="#FFFFFF"
                        />
                    </div>
                </div>

                {/* Slide Count control */}
                <div className="space-y-4 pt-2 border-t border-gray-200">
                    <div className="flex justify-between items-center">
                        <Label className="text-xs font-semibold text-gray-600">Canvas length</Label>
                        <div className="flex items-center gap-1 bg-surface border border-gray-200 p-1 rounded-lg shadow-sm">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-9 w-9 p-0 text-gray-700"
                                aria-label="Remove a slide"
                                disabled={isGrid}
                                onClick={() => onChange({ slideCount: Math.max(1, config.slideCount - 1) })}
                            >
                                -
                            </Button>
                            <span className="text-sm font-semibold w-10 text-center text-ink">{config.slideCount}</span>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-9 w-9 p-0 text-gray-700"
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
                                <Label htmlFor="slide-gap-input" className="text-xs font-semibold text-gray-600">
                                    Image padding
                                </Label>
                                <span className="text-xs font-semibold px-2 py-1 rounded bg-gray-100 text-gray-600 border border-gray-200">
                                    {config.gap}px
                                </span>
                            </div>
                            <input
                                id="slide-gap-input"
                                type="range"
                                min="0"
                                max="100"
                                step="10"
                                value={config.gap}
                                onChange={(e) => onChange({ gap: parseInt(e.target.value) })}
                                className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-500 hover:accent-primary-600"
                            />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
