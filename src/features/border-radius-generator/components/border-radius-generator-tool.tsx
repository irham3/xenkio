'use client';

import { useState, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Copy, Check, Link, LinkBreak, ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { ColorField, NumberField } from '@/features/box-shadow/components/css-fields';
import { buildBorderRadius, type Radii, type RadiusShape, type Unit } from '../lib/border-radius';

type Axis = 'horizontal' | 'vertical';

interface BorderRadiusState extends RadiusShape {
    linked: boolean;
    previewSize: number;
    previewColor: string;
}

interface PresetShape {
    name: string;
    unit: Unit;
    horizontal: Radii;
    vertical?: Radii;
}

const UNITS: Unit[] = ['px', '%', 'rem', 'em'];

const CORNERS = ['Top Left', 'Top Right', 'Bottom Right', 'Bottom Left'];

const PRESET_SHAPES: PresetShape[] = [
    { name: 'None', unit: 'px', horizontal: [0, 0, 0, 0] },
    { name: 'Rounded', unit: 'px', horizontal: [8, 8, 8, 8] },
    { name: 'Pill', unit: 'px', horizontal: [200, 200, 200, 200] },
    { name: 'Blob', unit: '%', horizontal: [30, 70, 70, 30], vertical: [30, 30, 70, 70] },
    { name: 'Leaf', unit: '%', horizontal: [50, 0, 50, 0] },
    { name: 'Drop', unit: '%', horizontal: [50, 50, 0, 50] },
    { name: 'Ticket', unit: 'px', horizontal: [12, 12, 0, 0] },
    { name: 'Badge', unit: 'px', horizontal: [0, 16, 16, 0] },
    { name: 'Message', unit: 'px', horizontal: [16, 16, 16, 0] },
    { name: 'Diamond', unit: '%', horizontal: [10, 50, 10, 50] },
];

const PREVIEW_COLORS = ['#0278B8', '#ec4899', '#14b8a6', '#f59e0b', '#3b82f6', '#8b5cf6', '#ef4444', '#22c55e'];

const DEFAULT_STATE: BorderRadiusState = {
    horizontal: [16, 16, 16, 16],
    vertical: [16, 16, 16, 16],
    elliptical: false,
    linked: true,
    unit: 'px',
    previewSize: 200,
    previewColor: '#0278B8',
};

const MAX_VALUES: Record<Unit, number> = {
    px: 200,
    '%': 100,
    rem: 20,
    em: 20,
};

function mapRadii([tl, tr, br, bl]: Radii, map: (radius: number, corner: number) => number): Radii {
    return [map(tl, 0), map(tr, 1), map(br, 2), map(bl, 3)];
}

export function BorderRadiusGeneratorTool() {
    const [state, setState] = useState<BorderRadiusState>(DEFAULT_STATE);
    const [copied, setCopied] = useState(false);

    const borderRadiusCss = useMemo(() => buildBorderRadius(state), [state]);
    const fullCss = `border-radius: ${borderRadiusCss};`;

    const maxValue = MAX_VALUES[state.unit];
    const step = state.unit === 'rem' || state.unit === 'em' ? 0.1 : 1;
    const axes: Axis[] = state.elliptical ? ['horizontal', 'vertical'] : ['horizontal'];

    const updateCorner = useCallback((axis: Axis, corner: number, value: number): void => {
        setState((prev) => ({
            ...prev,
            [axis]: mapRadii(prev[axis], (radius, i) => (prev.linked || i === corner ? value : radius)),
        }));
    }, []);

    const updateUnit = useCallback((unit: Unit): void => {
        setState((prev) => {
            const clamp = (v: number): number => Math.min(v, MAX_VALUES[unit]);
            return {
                ...prev,
                unit,
                horizontal: mapRadii(prev.horizontal, clamp),
                vertical: mapRadii(prev.vertical, clamp),
            };
        });
    }, []);

    const toggleLinked = useCallback((): void => {
        setState((prev) => {
            if (prev.linked) return { ...prev, linked: false };
            return {
                ...prev,
                linked: true,
                horizontal: mapRadii(prev.horizontal, () => prev.horizontal[0]),
                vertical: mapRadii(prev.vertical, () => prev.vertical[0]),
            };
        });
    }, []);

    const toggleElliptical = useCallback((): void => {
        setState((prev) => ({
            ...prev,
            elliptical: !prev.elliptical,
            vertical: prev.elliptical ? prev.vertical : prev.horizontal,
        }));
    }, []);

    const handleReset = useCallback((): void => {
        setState(DEFAULT_STATE);
    }, []);

    const applyPreset = useCallback((preset: PresetShape): void => {
        setState((prev) => ({
            ...prev,
            unit: preset.unit,
            horizontal: preset.horizontal,
            vertical: preset.vertical ?? preset.horizontal,
            elliptical: preset.vertical !== undefined,
            linked: false,
        }));
    }, []);

    const handleCopy = useCallback(async (): Promise<void> => {
        try {
            await navigator.clipboard.writeText(fullCss);
            setCopied(true);
            toast.success('CSS copied');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy CSS');
        }
    }, [fullCss]);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Preview */}
                <div className="flex items-center justify-center bg-gray-50 p-8 md:p-12 min-h-70">
                    <div
                        className="transition-colors duration-300"
                        style={{
                            width: `min(100%, ${state.previewSize}px)`,
                            aspectRatio: '1',
                            borderRadius: borderRadiusCss,
                            backgroundColor: state.previewColor,
                        }}
                    />
                </div>

                <div className="grid lg:grid-cols-5 gap-0">
                    {/* LEFT PANEL: Controls */}
                    <div className="min-w-0 lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-6">
                            {/* Unit Selection */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Unit</Label>
                                <div className="grid grid-cols-4 gap-2">
                                    {UNITS.map((u) => (
                                        <button
                                            key={u}
                                            onClick={() => updateUnit(u)}
                                            aria-pressed={state.unit === u}
                                            className={cn(
                                                'min-h-11 px-4 py-2 text-sm font-medium rounded-full border transition-colors duration-200',
                                                state.unit === u
                                                    ? 'bg-solid text-white border-ink'
                                                    : 'bg-washi-deep text-gray-700 border-transparent hover:text-ink',
                                            )}
                                        >
                                            {u}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Link/LinkBreak Toggle */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Label className="text-sm font-semibold text-ink">Corner values</Label>
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={toggleElliptical}
                                        aria-pressed={state.elliptical}
                                        className={cn(
                                            'h-11 text-xs transition-colors',
                                            state.elliptical && 'text-brand border-primary-300 bg-primary-50',
                                        )}
                                    >
                                        Elliptical
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={toggleLinked}
                                        aria-pressed={state.linked}
                                        className={cn(
                                            'h-11 text-xs gap-1.5 transition-colors',
                                            state.linked && 'text-brand border-primary-300 bg-primary-50',
                                        )}
                                    >
                                        {state.linked ? (
                                            <Link className="w-3.5 h-3.5" />
                                        ) : (
                                            <LinkBreak className="w-3.5 h-3.5" />
                                        )}
                                        {state.linked ? 'Linked' : 'Unlinked'}
                                    </Button>
                                </div>
                            </div>

                            {/* Corner Sliders */}
                            <div className="space-y-3">
                                {CORNERS.map((corner, index) =>
                                    axes.map((axis) => {
                                        const label = state.elliptical ? `${corner} ${axis}` : corner;
                                        return (
                                            <div key={label} className="space-y-1.5">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs text-gray-600">{label}</span>
                                                    <div className="flex items-center gap-1">
                                                        <NumberField
                                                            value={state[axis][index]}
                                                            onChange={(value) => updateCorner(axis, index, value)}
                                                            min={0}
                                                            max={maxValue}
                                                            step={step}
                                                            className="h-7 w-16 text-xs text-center font-mono"
                                                            aria-label={`${label} radius value`}
                                                        />
                                                        <span className="text-xs text-gray-600 w-6">{state.unit}</span>
                                                    </div>
                                                </div>
                                                <input
                                                    type="range"
                                                    min={0}
                                                    max={maxValue}
                                                    step={step}
                                                    value={state[axis][index]}
                                                    onChange={(e) => updateCorner(axis, index, Number(e.target.value))}
                                                    aria-label={`${label} border radius`}
                                                    className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                                />
                                            </div>
                                        );
                                    }),
                                )}
                            </div>

                            {/* Action buttons */}
                            <div className="flex gap-2">
                                <Button variant="outline" onClick={handleReset} className="flex-1 gap-1.5">
                                    <ArrowCounterClockwise className="w-4 h-4" weight="duotone" />
                                    Reset
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT PANEL: Preview Options, CSS Output, Presets */}
                    <div className="min-w-0 lg:col-span-3 p-5 lg:p-6 bg-gray-50/50">
                        <div className="space-y-6">
                            {/* Preview Color */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Preview color</Label>
                                <ColorField
                                    label="Preview color"
                                    value={state.previewColor}
                                    onChange={(previewColor) => setState((prev) => ({ ...prev, previewColor }))}
                                    inputClassName="w-28 bg-surface"
                                />
                                <div className="flex flex-wrap gap-2">
                                    {PREVIEW_COLORS.map((color) => (
                                        <button
                                            key={color}
                                            onClick={() => setState((prev) => ({ ...prev, previewColor: color }))}
                                            className={cn(
                                                'w-11 h-11 rounded-lg border-2 transition-colors duration-200',
                                                state.previewColor === color
                                                    ? 'border-gray-800 scale-110'
                                                    : 'border-gray-200 hover:border-gray-400',
                                            )}
                                            style={{ backgroundColor: color }}
                                            aria-label={`Set preview color to ${color}`}
                                            aria-pressed={state.previewColor === color}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Preview Size */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">
                                    Preview size: {state.previewSize}px
                                </Label>
                                <input
                                    type="range"
                                    min={80}
                                    max={300}
                                    value={state.previewSize}
                                    onChange={(e) =>
                                        setState((prev) => ({ ...prev, previewSize: parseInt(e.target.value) }))
                                    }
                                    aria-label="Preview size"
                                    className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                />
                            </div>

                            {/* CSS Output */}
                            <div className="space-y-2 pt-4 border-t border-gray-200">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-semibold text-ink">CSS code</Label>
                                    <Button
                                        variant="outline"
                                        onClick={handleCopy}
                                        className={cn(
                                            'h-11 text-xs gap-1.5 transition-colors',
                                            copied && 'text-success-600 border-success-500 bg-success-50',
                                        )}
                                    >
                                        {copied ? (
                                            <Check className="w-3 h-3" weight="duotone" />
                                        ) : (
                                            <Copy className="w-3 h-3" weight="duotone" />
                                        )}
                                        {copied ? 'Copied' : 'Copy CSS'}
                                    </Button>
                                </div>
                                <div className="theme-fixed bg-ink text-gray-100 rounded-lg p-4 font-mono text-sm leading-relaxed overflow-x-auto">
                                    <span className="text-primary-400">border-radius</span>
                                    <span className="text-gray-400">: </span>
                                    <span className="text-success-600 break-all">{borderRadiusCss}</span>
                                    <span className="text-gray-400">;</span>
                                </div>
                            </div>

                            {/* Preset Shapes */}
                            <div className="space-y-2 pt-4 border-t border-gray-200">
                                <Label className="text-sm font-semibold text-ink">Preset shapes</Label>
                                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                                    {PRESET_SHAPES.map((preset) => (
                                        <button
                                            key={preset.name}
                                            onClick={() => applyPreset(preset)}
                                            className="group relative min-w-0 flex flex-col items-center gap-1.5 p-2 rounded-lg border border-gray-200 hover:ring-2 hover:ring-primary hover:ring-offset-1 transition-colors bg-surface"
                                            title={preset.name}
                                        >
                                            <div
                                                className="w-10 h-10 bg-primary-400 transition-colors duration-200"
                                                style={{
                                                    borderRadius: buildBorderRadius({
                                                        ...preset,
                                                        vertical: preset.vertical ?? preset.horizontal,
                                                        elliptical: preset.vertical !== undefined,
                                                    }),
                                                }}
                                            />
                                            <span className="text-xs font-medium text-gray-600 group-hover:text-ink truncate w-full text-center">
                                                {preset.name}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
