'use client';

import { useState, useCallback, useId, useMemo } from 'react';
import { Choices } from '@/components/tools/spread';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { ColorField, NumberField } from '@/features/box-shadow/components/css-fields';
import { CssSheet, Group, SliderRow, Swatches } from '@/features/box-shadow/components/css-sheet';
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

const UNITS = (['px', '%', 'rem', 'em'] as const).map((unit) => ({ value: unit, label: unit }));

const CORNERS = ['Top left', 'Top right', 'Bottom right', 'Bottom left'];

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
    const unitName = useId();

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

    const toggle = (label: string, checked: boolean, onToggle: () => void) => (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-ink">
            <Switch checked={checked} onCheckedChange={onToggle} />
            {label}
        </label>
    );

    return (
        <CssSheet
            code={fullCss}
            stageClassName="paper-grid items-center justify-center"
            preview={
                <div
                    className="transition-colors duration-300"
                    style={{
                        width: `min(100%, ${state.previewSize}px)`,
                        aspectRatio: '1',
                        borderRadius: borderRadiusCss,
                        backgroundColor: state.previewColor,
                    }}
                />
            }
            extra={
                <Group title="Preset shapes">
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {PRESET_SHAPES.map((preset) => (
                            <button
                                key={preset.name}
                                type="button"
                                onClick={() => applyPreset(preset)}
                                className="group flex min-w-16 cursor-pointer flex-col items-center gap-1"
                            >
                                <span
                                    aria-hidden="true"
                                    className="size-11 bg-primary-400 transition-transform group-hover:-translate-y-0.5"
                                    style={{
                                        borderRadius: buildBorderRadius({
                                            ...preset,
                                            vertical: preset.vertical ?? preset.horizontal,
                                            elliptical: preset.vertical !== undefined,
                                        }),
                                    }}
                                />
                                <span className="link-action">{preset.name}</span>
                            </button>
                        ))}
                    </div>
                </Group>
            }
        >
            <Choices
                legend="Unit"
                showLegend
                name={unitName}
                value={state.unit}
                options={UNITS}
                onChange={updateUnit}
            />

            <div className="flex flex-wrap gap-x-6">
                {toggle('Same on all corners', state.linked, toggleLinked)}
                {toggle('Elliptical', state.elliptical, toggleElliptical)}
            </div>

            <div className="space-y-4">
                {CORNERS.map((corner, index) =>
                    axes.map((axis) => {
                        const label = state.elliptical ? `${corner} ${axis}` : corner;
                        return (
                            <div key={label} className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-ink">{label}</span>
                                    <NumberField
                                        value={state[axis][index]}
                                        onChange={(value) => updateCorner(axis, index, value)}
                                        min={0}
                                        max={maxValue}
                                        step={step}
                                        className="w-24 text-right font-mono text-[0.9375rem]"
                                        aria-label={`${label} radius value`}
                                    />
                                </div>
                                <Slider
                                    min={0}
                                    max={maxValue}
                                    step={step}
                                    value={[state[axis][index]]}
                                    onValueChange={([v]) => updateCorner(axis, index, v)}
                                    aria-label={`${label} border radius`}
                                />
                            </div>
                        );
                    }),
                )}
            </div>

            <Group title="Preview">
                <ColorField
                    label="Preview color"
                    value={state.previewColor}
                    onChange={(previewColor) => setState((prev) => ({ ...prev, previewColor }))}
                />
                <Swatches
                    colors={PREVIEW_COLORS}
                    value={state.previewColor}
                    onPick={(previewColor) => setState((prev) => ({ ...prev, previewColor }))}
                    label={(color) => `Set preview color to ${color}`}
                />
                <SliderRow
                    label="Size"
                    aria-label="Preview size"
                    shown={`${state.previewSize}px`}
                    value={state.previewSize}
                    min={80}
                    max={300}
                    onChange={(previewSize) => setState((prev) => ({ ...prev, previewSize }))}
                />
            </Group>
        </CssSheet>
    );
}
