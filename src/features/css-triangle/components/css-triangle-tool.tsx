'use client';

import { useState, useCallback, useMemo } from 'react';
import { Slider } from '@/components/ui/slider';
import { ColorField, NumberField } from '@/features/box-shadow/components/css-fields';
import { CssSheet, Group, Swatches } from '@/features/box-shadow/components/css-sheet';
import { cn } from '@/lib/utils';
import { buildTriangleStyle, toDeclarations, type TriangleDirection, type TriangleShape } from '../lib/triangle';

const DIRECTIONS: { value: TriangleDirection; label: string }[] = [
    { value: 'top', label: 'Top' },
    { value: 'right', label: 'Right' },
    { value: 'bottom', label: 'Bottom' },
    { value: 'left', label: 'Left' },
    { value: 'top-left', label: 'Top left' },
    { value: 'top-right', label: 'Top right' },
    { value: 'bottom-left', label: 'Bottom left' },
    { value: 'bottom-right', label: 'Bottom right' },
];

const PRESET_COLORS = [
    '#0278B8',
    '#ec4899',
    '#f59e0b',
    '#10b981',
    '#3b82f6',
    '#ef4444',
    '#8b5cf6',
    '#14b8a6',
    '#f97316',
    '#64748b',
];

const MIN_DIMENSION = 1;
const MAX_DIMENSION = 500;
const SLIDER_MIN = 10;
const SLIDER_MAX = 300;

const DEFAULT_STATE: TriangleShape = {
    direction: 'top',
    width: 100,
    height: 100,
    color: '#0278B8',
};

export function CssTriangleTool() {
    const [state, setState] = useState<TriangleShape>(DEFAULT_STATE);

    const triangleStyle = useMemo(() => buildTriangleStyle(state), [state]);
    const cssString = toDeclarations(triangleStyle)
        .map(([prop, val]) => `${prop}: ${val};`)
        .join('\n');

    const updateState = useCallback((partial: Partial<TriangleShape>): void => {
        setState((prev) => ({ ...prev, ...partial }));
    }, []);

    const sizeField = (label: string, key: 'width' | 'height') => (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
                <span className="text-ink">{label} in pixels</span>
                <NumberField
                    value={state[key]}
                    onChange={(value) => updateState({ [key]: Math.round(value) })}
                    min={MIN_DIMENSION}
                    max={MAX_DIMENSION}
                    aria-label={`Triangle ${key} in pixels`}
                    className="w-24 text-right font-mono text-[0.9375rem]"
                />
            </div>
            <Slider
                min={SLIDER_MIN}
                max={SLIDER_MAX}
                value={[state[key]]}
                onValueChange={([v]) => updateState({ [key]: v })}
                aria-label={`Triangle ${key}`}
            />
        </div>
    );

    return (
        <CssSheet
            code={cssString}
            stageClassName="paper-grid"
            preview={<div className="m-auto shrink-0" style={triangleStyle} />}
            extra={
                <p className="text-gray-600">
                    A zero-size element with one colored border and transparent adjacent borders forms the triangle
                </p>
            }
        >
            <Group title="Direction">
                <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-y-2">
                    {DIRECTIONS.map(({ value, label }) => {
                        const active = state.direction === value;
                        return (
                            <button
                                key={value}
                                type="button"
                                onClick={() => updateState({ direction: value })}
                                aria-pressed={active}
                                className={cn(
                                    'flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1.5 text-[0.9375rem]',
                                    active ? 'font-semibold text-ink underline underline-offset-4' : 'text-gray-600',
                                )}
                            >
                                <span className="flex h-5 items-center" aria-hidden="true">
                                    <span
                                        style={buildTriangleStyle({
                                            direction: value,
                                            width: 18,
                                            height: 18,
                                            color: active ? state.color : 'var(--color-gray-400)',
                                        })}
                                    />
                                </span>
                                {label}
                            </button>
                        );
                    })}
                </div>
            </Group>

            {sizeField('Width', 'width')}
            {sizeField('Height', 'height')}

            <Group title="Color">
                <ColorField label="Triangle color" value={state.color} onChange={(color) => updateState({ color })} />
                <Swatches
                    colors={PRESET_COLORS}
                    value={state.color}
                    onPick={(color) => updateState({ color })}
                    label={(color) => `Select color ${color}`}
                />
            </Group>
        </CssSheet>
    );
}
