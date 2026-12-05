'use client';

import { useState, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Copy, Check, ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { ColorField, NumberField } from '@/features/box-shadow/components/css-fields';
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
    const [copied, setCopied] = useState(false);

    const triangleStyle = useMemo(() => buildTriangleStyle(state), [state]);
    const declarations = useMemo(() => toDeclarations(triangleStyle), [triangleStyle]);
    const cssString = declarations.map(([prop, val]) => `${prop}: ${val};`).join('\n');

    const updateState = useCallback((partial: Partial<TriangleShape>): void => {
        setState((prev) => ({ ...prev, ...partial }));
    }, []);

    const handleCopy = useCallback(async (): Promise<void> => {
        try {
            await navigator.clipboard.writeText(cssString);
            setCopied(true);
            toast.success('CSS copied');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy CSS');
        }
    }, [cssString]);

    const handleReset = useCallback((): void => {
        setState(DEFAULT_STATE);
    }, []);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Triangle Preview */}
                <div className="relative">
                    <div
                        className="w-full overflow-auto p-4 rounded-t-2xl bg-[repeating-conic-gradient(#f3f4f6_0%_25%,#ffffff_0%_50%)] bg-size-[20px_20px] flex"
                        style={{ minHeight: '240px' }}
                    >
                        <div className="m-auto shrink-0" style={triangleStyle} />
                    </div>
                </div>

                <div className="grid lg:grid-cols-5 gap-0">
                    {/* LEFT PANEL: Controls */}
                    <div className="min-w-0 lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-6">
                            {/* Direction */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Direction</Label>
                                <div className="grid grid-cols-4 gap-2">
                                    {DIRECTIONS.map(({ value, label }) => (
                                        <button
                                            key={value}
                                            onClick={() => updateState({ direction: value })}
                                            title={label}
                                            aria-pressed={state.direction === value}
                                            className={cn(
                                                'min-h-11 px-2 py-2 text-sm font-medium rounded-xl border transition-colors duration-200 flex flex-col items-center gap-0.5',
                                                state.direction === value
                                                    ? 'bg-solid text-white border-ink'
                                                    : 'bg-washi-deep text-gray-700 border-transparent hover:text-ink',
                                            )}
                                        >
                                            <span className="h-4 flex items-center" aria-hidden="true">
                                                <span
                                                    style={buildTriangleStyle({
                                                        direction: value,
                                                        width: 12,
                                                        height: 12,
                                                        color: 'currentColor',
                                                    })}
                                                />
                                            </span>
                                            <span className="text-xs leading-none">{label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Width */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Width: {state.width}px</Label>
                                <input
                                    type="range"
                                    min={SLIDER_MIN}
                                    max={SLIDER_MAX}
                                    value={state.width}
                                    onChange={(e) => updateState({ width: parseInt(e.target.value) })}
                                    aria-label="Triangle width"
                                    className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                />
                                <NumberField
                                    value={state.width}
                                    onChange={(value) => updateState({ width: Math.round(value) })}
                                    min={MIN_DIMENSION}
                                    max={MAX_DIMENSION}
                                    aria-label="Triangle width in pixels"
                                    className="h-9 w-24 font-mono text-xs"
                                />
                            </div>

                            {/* Height */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Height: {state.height}px</Label>
                                <input
                                    type="range"
                                    min={SLIDER_MIN}
                                    max={SLIDER_MAX}
                                    value={state.height}
                                    onChange={(e) => updateState({ height: parseInt(e.target.value) })}
                                    aria-label="Triangle height"
                                    className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                />
                                <NumberField
                                    value={state.height}
                                    onChange={(value) => updateState({ height: Math.round(value) })}
                                    min={MIN_DIMENSION}
                                    max={MAX_DIMENSION}
                                    aria-label="Triangle height in pixels"
                                    className="h-9 w-24 font-mono text-xs"
                                />
                            </div>

                            {/* Color */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Color</Label>
                                <ColorField
                                    label="Triangle color"
                                    value={state.color}
                                    onChange={(color) => updateState({ color })}
                                    inputClassName="w-28"
                                />
                                <div className="flex flex-wrap gap-1.5">
                                    {PRESET_COLORS.map((c) => (
                                        <button
                                            key={c}
                                            onClick={() => updateState({ color: c })}
                                            className={cn(
                                                'w-11 h-11 rounded-md border transition-colors',
                                                state.color === c
                                                    ? 'ring-2 ring-primary ring-offset-1 border-primary'
                                                    : 'border-gray-200 hover:border-gray-300',
                                            )}
                                            style={{ backgroundColor: c }}
                                            title={c}
                                            aria-label={`Select color ${c}`}
                                            aria-pressed={state.color === c}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Reset button */}
                            <Button variant="outline" onClick={handleReset} className="w-full gap-1.5">
                                <ArrowCounterClockwise className="w-4 h-4" weight="duotone" />
                                Reset
                            </Button>
                        </div>
                    </div>

                    {/* RIGHT PANEL: CSS Output */}
                    <div className="min-w-0 lg:col-span-3 p-5 lg:p-6 bg-gray-50/50">
                        <div className="space-y-6">
                            {/* CSS Output */}
                            <div className="space-y-2">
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
                                    {declarations.map(([prop, val]) => (
                                        <div key={prop}>
                                            <span className="text-primary-400">{prop}</span>
                                            <span className="text-gray-400">: </span>
                                            <span className="text-success-600">{val}</span>
                                            <span className="text-gray-400">;</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Direction Quick Reference */}
                            <div className="space-y-2 pt-4 border-t border-gray-200">
                                <Label className="text-sm font-semibold text-ink">Quick reference</Label>
                                <div className="grid grid-cols-4 gap-2">
                                    {DIRECTIONS.map(({ value, label }) => (
                                        <button
                                            key={value}
                                            onClick={() => updateState({ direction: value })}
                                            className={cn(
                                                'group relative aspect-square rounded-lg border overflow-hidden flex items-center justify-center transition-colors hover:ring-2 hover:ring-primary hover:ring-offset-1',
                                                state.direction === value
                                                    ? 'border-primary bg-primary-50'
                                                    : 'border-gray-200 bg-surface',
                                            )}
                                            title={label}
                                        >
                                            <div
                                                style={buildTriangleStyle({
                                                    direction: value,
                                                    width: 24,
                                                    height: 24,
                                                    color: state.direction === value ? '#0278B8' : '#9ca3af',
                                                })}
                                            />
                                            <div className="absolute inset-x-0 bottom-0 px-1 py-0.5">
                                                <span
                                                    className={cn(
                                                        'text-xs font-medium truncate block text-center',
                                                        state.direction === value ? 'text-brand' : 'text-gray-600',
                                                    )}
                                                >
                                                    {label}
                                                </span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* How it works */}
                            <div className="space-y-2 pt-4 border-t border-gray-200">
                                <Label className="text-sm font-semibold text-ink">How it works</Label>
                                <p className="text-xs text-gray-600 leading-relaxed">
                                    A zero-size element with one colored border and transparent adjacent borders forms
                                    the triangle.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
