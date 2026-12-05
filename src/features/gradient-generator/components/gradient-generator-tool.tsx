'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Copy, Check, Plus, Trash, Shuffle, ArrowsOut, CornersIn } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { ColorField } from '@/features/box-shadow/components/css-fields';
import { midpointOfLargestGap, rankById } from '../lib/positions';
import { StopBar } from './stop-bar';

type GradientType = 'linear' | 'radial' | 'conic';
type RadialShape = 'circle' | 'ellipse';

interface ColorStop {
    id: string;
    color: string;
    position: number;
}

interface GradientState {
    type: GradientType;
    angle: number;
    radialShape: RadialShape;
    radialPositionX: number;
    radialPositionY: number;
    colorStops: ColorStop[];
}

interface PresetGradient {
    name: string;
    state: GradientState;
}

const GRADIENT_TYPES: { value: GradientType; label: string }[] = [
    { value: 'linear', label: 'Linear' },
    { value: 'radial', label: 'Radial' },
    { value: 'conic', label: 'Conic' },
];

const PRESET_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

function createId(): string {
    return Math.random().toString(36).substring(2, 9);
}

function createStop(color: string, position: number): ColorStop {
    return { id: createId(), color, position };
}

const PRESET_GRADIENTS: PresetGradient[] = [
    {
        name: 'Sunset',
        state: {
            type: 'linear',
            angle: 135,
            radialShape: 'circle',
            radialPositionX: 50,
            radialPositionY: 50,
            colorStops: [createStop('#FF512F', 0), createStop('#F09819', 100)],
        },
    },
    {
        name: 'Ocean',
        state: {
            type: 'linear',
            angle: 90,
            radialShape: 'circle',
            radialPositionX: 50,
            radialPositionY: 50,
            colorStops: [createStop('#2193b0', 0), createStop('#6dd5ed', 100)],
        },
    },
    {
        name: 'Purple Haze',
        state: {
            type: 'linear',
            angle: 135,
            radialShape: 'circle',
            radialPositionX: 50,
            radialPositionY: 50,
            colorStops: [createStop('#7B2FF7', 0), createStop('#C471F5', 50), createStop('#FA71CD', 100)],
        },
    },
    {
        name: 'Emerald',
        state: {
            type: 'linear',
            angle: 180,
            radialShape: 'circle',
            radialPositionX: 50,
            radialPositionY: 50,
            colorStops: [createStop('#11998e', 0), createStop('#38ef7d', 100)],
        },
    },
    {
        name: 'Fire',
        state: {
            type: 'radial',
            angle: 0,
            radialShape: 'circle',
            radialPositionX: 50,
            radialPositionY: 50,
            colorStops: [createStop('#f5af19', 0), createStop('#f12711', 100)],
        },
    },
    {
        name: 'Northern Lights',
        state: {
            type: 'linear',
            angle: 45,
            radialShape: 'circle',
            radialPositionX: 50,
            radialPositionY: 50,
            colorStops: [createStop('#43cea2', 0), createStop('#185a9d', 100)],
        },
    },
    {
        name: 'Cotton Candy',
        state: {
            type: 'linear',
            angle: 90,
            radialShape: 'circle',
            radialPositionX: 50,
            radialPositionY: 50,
            colorStops: [createStop('#FFDEE9', 0), createStop('#B5FFFC', 100)],
        },
    },
    {
        name: 'Midnight',
        state: {
            type: 'linear',
            angle: 180,
            radialShape: 'circle',
            radialPositionX: 50,
            radialPositionY: 50,
            colorStops: [createStop('#0f0c29', 0), createStop('#302b63', 50), createStop('#24243e', 100)],
        },
    },
    {
        name: 'Rainbow Conic',
        state: {
            type: 'conic',
            angle: 0,
            radialShape: 'circle',
            radialPositionX: 50,
            radialPositionY: 50,
            colorStops: [
                createStop('#ff0000', 0),
                createStop('#ff8800', 17),
                createStop('#ffff00', 33),
                createStop('#00ff00', 50),
                createStop('#0088ff', 67),
                createStop('#8800ff', 83),
                createStop('#ff0000', 100),
            ],
        },
    },
    {
        name: 'Peach',
        state: {
            type: 'linear',
            angle: 135,
            radialShape: 'circle',
            radialPositionX: 50,
            radialPositionY: 50,
            colorStops: [createStop('#ffecd2', 0), createStop('#fcb69f', 100)],
        },
    },
];

const RANDOM_COLORS = [
    '#FF6B6B',
    '#4ECDC4',
    '#45B7D1',
    '#96CEB4',
    '#FFEAA7',
    '#DDA0DD',
    '#98D8C8',
    '#F7DC6F',
    '#BB8FCE',
    '#85C1E9',
    '#F1948A',
    '#82E0AA',
    '#F8C471',
    '#AED6F1',
    '#D7BDE2',
    '#A3E4D7',
    '#FAD7A0',
    '#A9CCE3',
    '#D5F5E3',
    '#FADBD8',
];

function buildStopList(colorStops: ColorStop[]): string {
    return colorStops
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((s) => `${s.color} ${s.position}%`)
        .join(', ');
}

function buildGradientCss(state: GradientState): string {
    const stops = buildStopList(state.colorStops);

    switch (state.type) {
        case 'linear':
            return `linear-gradient(${state.angle}deg, ${stops})`;
        case 'radial':
            return `radial-gradient(${state.radialShape} at ${state.radialPositionX}% ${state.radialPositionY}%, ${stops})`;
        case 'conic':
            return `conic-gradient(from ${state.angle}deg at ${state.radialPositionX}% ${state.radialPositionY}%, ${stops})`;
    }
}

const DEFAULT_STATE: GradientState = {
    type: 'linear',
    angle: 135,
    radialShape: 'circle',
    radialPositionX: 50,
    radialPositionY: 50,
    colorStops: [createStop('#0278B8', 0), createStop('#0A1A2A', 100)],
};

export function GradientGeneratorTool() {
    const [state, setState] = useState<GradientState>(DEFAULT_STATE);
    const [copied, setCopied] = useState(false);
    const [isFullScreen, setIsFullScreen] = useState(false);

    const gradientCss = useMemo(() => buildGradientCss(state), [state]);
    const fullCss = `background: ${gradientCss};`;

    const updateState = useCallback((partial: Partial<GradientState>): void => {
        setState((prev) => ({ ...prev, ...partial }));
    }, []);

    const updateColorStop = useCallback((id: string, updates: Partial<ColorStop>): void => {
        setState((prev) => ({
            ...prev,
            colorStops: prev.colorStops.map((stop) => (stop.id === id ? { ...stop, ...updates } : stop)),
        }));
    }, []);

    const addColorStop = useCallback((position?: number): void => {
        const color = RANDOM_COLORS[Math.floor(Math.random() * RANDOM_COLORS.length)];
        setState((prev) => ({
            ...prev,
            colorStops: [
                ...prev.colorStops,
                createStop(color, position ?? midpointOfLargestGap(prev.colorStops.map((s) => s.position))),
            ],
        }));
    }, []);

    const removeColorStop = useCallback((id: string): void => {
        setState((prev) => {
            if (prev.colorStops.length <= 2) return prev;
            return { ...prev, colorStops: prev.colorStops.filter((s) => s.id !== id) };
        });
    }, []);

    const handleCopy = useCallback(async (): Promise<void> => {
        try {
            await navigator.clipboard.writeText(fullCss);
            setCopied(true);
            toast.success('CSS copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy CSS');
        }
    }, [fullCss]);

    const handleRandomGradient = useCallback((): void => {
        const types: GradientType[] = ['linear', 'radial', 'conic'];
        const type = types[Math.floor(Math.random() * types.length)];
        const numStops = 2 + Math.floor(Math.random() * 3);
        const colorStops: ColorStop[] = [];
        for (let i = 0; i < numStops; i++) {
            const color = RANDOM_COLORS[Math.floor(Math.random() * RANDOM_COLORS.length)];
            const position = Math.round((i / (numStops - 1)) * 100);
            colorStops.push(createStop(color, position));
        }
        setState({
            type,
            angle: Math.round(Math.random() * 360),
            radialShape: Math.random() > 0.5 ? 'circle' : 'ellipse',
            radialPositionX: 50,
            radialPositionY: 50,
            colorStops,
        });
    }, []);

    const applyPreset = useCallback((preset: PresetGradient): void => {
        setState({
            ...preset.state,
            colorStops: preset.state.colorStops.map((s) => ({ ...s, id: createId() })),
        });
    }, []);

    useEffect(() => {
        if (!isFullScreen) return;
        const exitOnEscape = (e: KeyboardEvent): void => {
            if (e.key === 'Escape') setIsFullScreen(false);
        };
        window.addEventListener('keydown', exitOnEscape);
        return () => window.removeEventListener('keydown', exitOnEscape);
    }, [isFullScreen]);

    const stopRanks = rankById(state.colorStops, (stop) => stop.position);

    if (isFullScreen) {
        return (
            <div className="fixed inset-0 z-60">
                <div className="absolute inset-0" style={{ background: gradientCss }} />
                <Button
                    variant="outline"
                    onClick={() => setIsFullScreen(false)}
                    autoFocus
                    className="absolute top-4 right-4 bg-surface/90 hover:bg-surface"
                >
                    <CornersIn className="w-4 h-4 mr-2" />
                    Exit full screen
                </Button>
            </div>
        );
    }

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Gradient Preview */}
                <div className="relative">
                    <div className="w-full rounded-t-2xl" style={{ background: gradientCss, minHeight: '240px' }} />
                    <Button
                        variant="outline"
                        onClick={() => setIsFullScreen(true)}
                        className="absolute top-3 right-3 bg-surface/90 hover:bg-surface"
                        aria-label="Show gradient full screen"
                    >
                        <ArrowsOut className="w-4 h-4" weight="duotone" />
                    </Button>
                </div>

                <div className="grid lg:grid-cols-5 gap-0">
                    {/* LEFT PANEL: Controls */}
                    <div className="min-w-0 lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-6">
                            {/* Gradient Type */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Gradient type</Label>
                                <div className="grid grid-cols-3 gap-2">
                                    {GRADIENT_TYPES.map(({ value, label }) => (
                                        <button
                                            key={value}
                                            onClick={() => updateState({ type: value })}
                                            aria-pressed={state.type === value}
                                            className={cn(
                                                'min-h-11 px-4 py-2 text-sm font-medium rounded-full border transition-colors duration-200',
                                                state.type === value
                                                    ? 'bg-solid text-white border-ink'
                                                    : 'bg-washi-deep text-gray-700 border-transparent hover:text-ink',
                                            )}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Angle (linear & conic) */}
                            {(state.type === 'linear' || state.type === 'conic') && (
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold text-ink">Angle: {state.angle}°</Label>
                                    <input
                                        type="range"
                                        min={0}
                                        max={360}
                                        value={state.angle}
                                        onChange={(e) => updateState({ angle: parseInt(e.target.value) })}
                                        aria-label="Gradient angle"
                                        className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                    />
                                    <div className="flex flex-wrap gap-1.5">
                                        {PRESET_ANGLES.map((a) => (
                                            <button
                                                key={a}
                                                onClick={() => updateState({ angle: a })}
                                                aria-pressed={state.angle === a}
                                                className={cn(
                                                    'min-h-11 px-3 text-xs rounded-full border transition-colors',
                                                    state.angle === a
                                                        ? 'bg-solid text-white border-ink'
                                                        : 'bg-washi-deep text-gray-700 border-transparent hover:text-ink',
                                                )}
                                            >
                                                {a}°
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Radial shape */}
                            {state.type === 'radial' && (
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold text-ink">Shape</Label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {(['circle', 'ellipse'] as const).map((shape) => (
                                            <button
                                                key={shape}
                                                onClick={() => updateState({ radialShape: shape })}
                                                aria-pressed={state.radialShape === shape}
                                                className={cn(
                                                    'min-h-11 px-4 py-2 text-sm font-medium rounded-full border capitalize transition-colors duration-200',
                                                    state.radialShape === shape
                                                        ? 'bg-solid text-white border-ink'
                                                        : 'bg-washi-deep text-gray-700 border-transparent hover:text-ink',
                                                )}
                                            >
                                                {shape}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Center position (radial & conic) */}
                            {state.type !== 'linear' && (
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold text-ink">
                                        Position: {state.radialPositionX}% / {state.radialPositionY}%
                                    </Label>
                                    <div className="space-y-1.5">
                                        {(
                                            [
                                                ['X', 'radialPositionX'],
                                                ['Y', 'radialPositionY'],
                                            ] as const
                                        ).map(([axis, key]) => (
                                            <div key={key} className="flex items-center gap-2">
                                                <span className="text-xs text-gray-600 w-4">{axis}</span>
                                                <input
                                                    type="range"
                                                    min={0}
                                                    max={100}
                                                    value={state[key]}
                                                    onChange={(e) => updateState({ [key]: parseInt(e.target.value) })}
                                                    aria-label={`Center position ${axis}`}
                                                    className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Action buttons */}
                            <div className="flex gap-2">
                                <Button variant="outline" onClick={handleRandomGradient} className="flex-1 gap-1.5">
                                    <Shuffle className="w-4 h-4" weight="duotone" />
                                    Random
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setIsFullScreen(true)}
                                    className="flex-1 gap-1.5"
                                >
                                    <ArrowsOut className="w-4 h-4" weight="duotone" />
                                    Full screen
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT PANEL: Color Stops, CSS Output, Presets */}
                    <div className="min-w-0 lg:col-span-3 p-5 lg:p-6 bg-gray-50/50">
                        <div className="space-y-6">
                            {/* Color Stops */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-semibold text-ink">Color stops</Label>
                                    <Button
                                        variant="outline"
                                        onClick={() => addColorStop()}
                                        className="h-11 text-xs gap-1"
                                    >
                                        <Plus className="w-3 h-3" weight="duotone" />
                                        Add stop
                                    </Button>
                                </div>
                                <StopBar
                                    stops={state.colorStops}
                                    stopList={buildStopList(state.colorStops)}
                                    onMove={(id, position) => updateColorStop(id, { position })}
                                    onAdd={addColorStop}
                                />
                                <p className="text-xs text-gray-600">
                                    Drag a handle to move a stop, click the bar to add one
                                </p>
                                <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                                    {state.colorStops.map((stop, index) => (
                                        <div
                                            key={stop.id}
                                            style={{ order: stopRanks.get(stop.id) }}
                                            className="shrink-0 flex flex-wrap items-center gap-2 p-2 bg-surface rounded-lg border border-gray-200"
                                        >
                                            <ColorField
                                                label={`Color of stop ${index + 1}`}
                                                value={stop.color}
                                                onChange={(color) => updateColorStop(stop.id, { color })}
                                                inputClassName="w-24"
                                            />
                                            <div className="flex items-center gap-1 flex-1 basis-20 min-w-0">
                                                <input
                                                    type="range"
                                                    min={0}
                                                    max={100}
                                                    value={stop.position}
                                                    onChange={(e) =>
                                                        updateColorStop(stop.id, { position: parseInt(e.target.value) })
                                                    }
                                                    aria-label={`Position of stop ${index + 1}`}
                                                    className="flex-1 min-w-0 h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                                />
                                                <span className="text-xs text-gray-600 w-8 text-right tabular-nums">
                                                    {stop.position}%
                                                </span>
                                            </div>
                                            <button
                                                onClick={() => removeColorStop(stop.id)}
                                                disabled={state.colorStops.length <= 2}
                                                className={cn(
                                                    'p-1.5 rounded-md transition-colors shrink-0',
                                                    state.colorStops.length <= 2
                                                        ? 'text-gray-300 cursor-not-allowed'
                                                        : 'text-gray-600 hover:text-error-600 hover:bg-error-50',
                                                )}
                                                aria-label={`Remove stop ${index + 1}`}
                                            >
                                                <Trash className="w-3.5 h-3.5" weight="duotone" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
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
                                    <span className="text-primary-400">background</span>
                                    <span className="text-gray-400">: </span>
                                    <span className="text-success-600 break-all">{gradientCss}</span>
                                    <span className="text-gray-400">;</span>
                                </div>
                            </div>

                            {/* Preset Gradients */}
                            <div className="space-y-2 pt-4 border-t border-gray-200">
                                <Label className="text-sm font-semibold text-ink">Preset gradients</Label>
                                <div className="grid grid-cols-5 gap-2">
                                    {PRESET_GRADIENTS.map((preset) => (
                                        <button
                                            key={preset.name}
                                            onClick={() => applyPreset(preset)}
                                            className="group relative aspect-square rounded-lg border border-gray-200 overflow-hidden hover:ring-2 hover:ring-primary hover:ring-offset-1 transition-colors"
                                            title={preset.name}
                                        >
                                            <div
                                                className="absolute inset-0"
                                                style={{ background: buildGradientCss(preset.state) }}
                                            />
                                            <div className="absolute inset-x-0 bottom-0 bg-black/50 px-1 py-0.5 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                                                <span className="text-white text-xs font-medium truncate block text-center">
                                                    {preset.name}
                                                </span>
                                            </div>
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
