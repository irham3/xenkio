'use client';

import { useState, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Copy, Check, Plus, Trash, Shuffle } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { ColorField, hexToRgba } from './css-fields';

interface ShadowLayer {
    id: string;
    horizontalOffset: number;
    verticalOffset: number;
    blur: number;
    spread: number;
    color: string;
    opacity: number;
    inset: boolean;
}

interface PresetShadow {
    name: string;
    layers: Omit<ShadowLayer, 'id'>[];
}

function createId(): string {
    return Math.random().toString(36).substring(2, 9);
}

function createLayer(overrides?: Partial<Omit<ShadowLayer, 'id'>>): ShadowLayer {
    return {
        id: createId(),
        horizontalOffset: 0,
        verticalOffset: 4,
        blur: 12,
        spread: 0,
        color: '#000000',
        opacity: 15,
        inset: false,
        ...overrides,
    };
}

function buildShadowCss(layers: Omit<ShadowLayer, 'id'>[]): string {
    if (layers.length === 0) return 'none';
    return layers
        .map((layer) => {
            const inset = layer.inset ? 'inset ' : '';
            const color = hexToRgba(layer.color, layer.opacity);
            return `${inset}${layer.horizontalOffset}px ${layer.verticalOffset}px ${layer.blur}px ${layer.spread}px ${color}`;
        })
        .join(', ');
}

const PRESET_SHADOWS: PresetShadow[] = [
    {
        name: 'Subtle',
        layers: [
            { horizontalOffset: 0, verticalOffset: 1, blur: 3, spread: 0, color: '#000000', opacity: 10, inset: false },
        ],
    },
    {
        name: 'Soft',
        layers: [
            {
                horizontalOffset: 0,
                verticalOffset: 4,
                blur: 12,
                spread: 0,
                color: '#000000',
                opacity: 10,
                inset: false,
            },
        ],
    },
    {
        name: 'Medium',
        layers: [
            {
                horizontalOffset: 0,
                verticalOffset: 4,
                blur: 16,
                spread: -2,
                color: '#000000',
                opacity: 15,
                inset: false,
            },
        ],
    },
    {
        name: 'Large',
        layers: [
            {
                horizontalOffset: 0,
                verticalOffset: 10,
                blur: 30,
                spread: -5,
                color: '#000000',
                opacity: 20,
                inset: false,
            },
        ],
    },
    {
        name: 'Sharp',
        layers: [
            { horizontalOffset: 4, verticalOffset: 4, blur: 0, spread: 0, color: '#000000', opacity: 25, inset: false },
        ],
    },
    {
        name: 'Elevated',
        layers: [
            { horizontalOffset: 0, verticalOffset: 1, blur: 3, spread: 0, color: '#000000', opacity: 8, inset: false },
            {
                horizontalOffset: 0,
                verticalOffset: 12,
                blur: 32,
                spread: -4,
                color: '#000000',
                opacity: 15,
                inset: false,
            },
        ],
    },
    {
        name: 'Dreamy',
        layers: [
            { horizontalOffset: 0, verticalOffset: 4, blur: 8, spread: 0, color: '#6366f1', opacity: 20, inset: false },
            {
                horizontalOffset: 0,
                verticalOffset: 8,
                blur: 24,
                spread: 0,
                color: '#6366f1',
                opacity: 10,
                inset: false,
            },
        ],
    },
    {
        name: 'Inset',
        layers: [
            { horizontalOffset: 0, verticalOffset: 2, blur: 8, spread: 0, color: '#000000', opacity: 20, inset: true },
        ],
    },
    {
        name: 'Outline glow',
        layers: [
            { horizontalOffset: 0, verticalOffset: 0, blur: 0, spread: 3, color: '#6366f1', opacity: 50, inset: false },
        ],
    },
    {
        name: 'Layered',
        layers: [
            { horizontalOffset: 0, verticalOffset: 1, blur: 2, spread: 0, color: '#000000', opacity: 5, inset: false },
            { horizontalOffset: 0, verticalOffset: 2, blur: 4, spread: 0, color: '#000000', opacity: 5, inset: false },
            { horizontalOffset: 0, verticalOffset: 4, blur: 8, spread: 0, color: '#000000', opacity: 5, inset: false },
            { horizontalOffset: 0, verticalOffset: 8, blur: 16, spread: 0, color: '#000000', opacity: 5, inset: false },
        ],
    },
];

const RANDOM_COLORS = [
    '#000000',
    '#1a1a1a',
    '#333333',
    '#6366f1',
    '#ec4899',
    '#8b5cf6',
    '#3b82f6',
    '#10b981',
    '#f59e0b',
    '#ef4444',
];

const DEFAULT_LAYERS: ShadowLayer[] = [
    createLayer({ horizontalOffset: 0, verticalOffset: 4, blur: 12, spread: 0, color: '#000000', opacity: 15 }),
];

export function BoxShadowGenerator() {
    const [layers, setLayers] = useState<ShadowLayer[]>(DEFAULT_LAYERS);
    const [bgColor, setBgColor] = useState('#ffffff');
    const [boxColor, setBoxColor] = useState('#ffffff');
    const [copied, setCopied] = useState(false);

    const shadowCss = useMemo(() => buildShadowCss(layers), [layers]);
    const fullCss = `box-shadow: ${shadowCss};`;

    const updateLayer = useCallback((id: string, updates: Partial<Omit<ShadowLayer, 'id'>>): void => {
        setLayers((prev) => prev.map((layer) => (layer.id === id ? { ...layer, ...updates } : layer)));
    }, []);

    const addLayer = useCallback((): void => {
        setLayers((prev) => [...prev, createLayer()]);
    }, []);

    const removeLayer = useCallback((id: string): void => {
        setLayers((prev) => {
            if (prev.length <= 1) return prev;
            return prev.filter((l) => l.id !== id);
        });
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

    const handleRandom = useCallback((): void => {
        const numLayers = 1 + Math.floor(Math.random() * 3);
        const newLayers: ShadowLayer[] = [];
        for (let i = 0; i < numLayers; i++) {
            const color = RANDOM_COLORS[Math.floor(Math.random() * RANDOM_COLORS.length)];
            newLayers.push(
                createLayer({
                    horizontalOffset: Math.round((Math.random() - 0.5) * 40),
                    verticalOffset: Math.round(Math.random() * 30),
                    blur: Math.round(Math.random() * 40),
                    spread: Math.round((Math.random() - 0.5) * 20),
                    color,
                    opacity: 10 + Math.round(Math.random() * 30),
                    inset: Math.random() > 0.8,
                }),
            );
        }
        setLayers(newLayers);
    }, []);

    const applyPreset = useCallback((preset: PresetShadow): void => {
        setLayers(preset.layers.map((l) => ({ ...l, id: createId() })));
    }, []);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Preview */}
                <div
                    className="w-full flex items-center justify-center rounded-t-2xl"
                    style={{ backgroundColor: bgColor, minHeight: '240px' }}
                >
                    <div
                        className="w-40 h-40 rounded-2xl transition-shadow duration-200"
                        style={{
                            backgroundColor: boxColor,
                            boxShadow: shadowCss,
                        }}
                    />
                </div>

                <div className="grid lg:grid-cols-5 gap-0">
                    {/* LEFT PANEL: Controls */}
                    <div className="min-w-0 lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-6">
                            {/* Colors */}
                            <div className="space-y-3">
                                <Label className="text-sm font-semibold text-ink">Colors</Label>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1.5 min-w-0">
                                        <span className="text-xs text-gray-600">Background</span>
                                        <ColorField
                                            label="Background color"
                                            value={bgColor}
                                            onChange={setBgColor}
                                            size="sm"
                                        />
                                    </div>
                                    <div className="space-y-1.5 min-w-0">
                                        <span className="text-xs text-gray-600">Box</span>
                                        <ColorField
                                            label="Box color"
                                            value={boxColor}
                                            onChange={setBoxColor}
                                            size="sm"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-2">
                                <Button variant="outline" onClick={handleRandom} className="flex-1 gap-1.5">
                                    <Shuffle className="w-4 h-4" weight="duotone" />
                                    Random
                                </Button>
                                <Button variant="outline" onClick={addLayer} className="flex-1 gap-1.5">
                                    <Plus className="w-4 h-4" weight="duotone" />
                                    Add layer
                                </Button>
                            </div>

                            {/* Presets */}
                            <div className="space-y-2 pt-4 border-t border-gray-200">
                                <Label className="text-sm font-semibold text-ink">Presets</Label>
                                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                                    {PRESET_SHADOWS.map((preset) => (
                                        <button
                                            key={preset.name}
                                            onClick={() => applyPreset(preset)}
                                            className="group relative aspect-square rounded-lg border border-gray-200 overflow-hidden hover:ring-2 hover:ring-primary hover:ring-offset-1 transition-colors bg-surface flex items-center justify-center"
                                            title={preset.name}
                                        >
                                            <div
                                                className="w-8 h-8 rounded-md bg-surface"
                                                style={{
                                                    boxShadow: buildShadowCss(preset.layers),
                                                }}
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

                    {/* RIGHT PANEL: Shadow Layers & CSS Output */}
                    <div className="min-w-0 lg:col-span-3 p-5 lg:p-6 bg-gray-50/50">
                        <div className="space-y-6">
                            {/* Shadow Layers */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-semibold text-ink">
                                        Shadow layers ({layers.length})
                                    </Label>
                                </div>
                                <div className="space-y-3 max-h-96 overflow-y-auto">
                                    {layers.map((layer, index) => (
                                        <div
                                            key={layer.id}
                                            className="p-3 bg-surface rounded-lg border border-gray-200 space-y-3"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-medium text-gray-700">
                                                    Layer {index + 1}
                                                </span>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => updateLayer(layer.id, { inset: !layer.inset })}
                                                        aria-pressed={layer.inset}
                                                        className={cn(
                                                            'min-h-11 px-3 text-xs rounded-full border transition-colors',
                                                            layer.inset
                                                                ? 'bg-solid text-white border-ink'
                                                                : 'bg-washi-deep text-gray-700 border-transparent hover:text-ink',
                                                        )}
                                                    >
                                                        Inset
                                                    </button>
                                                    <button
                                                        onClick={() => removeLayer(layer.id)}
                                                        disabled={layers.length <= 1}
                                                        className={cn(
                                                            'p-1.5 rounded-md transition-colors',
                                                            layers.length <= 1
                                                                ? 'text-gray-300 cursor-not-allowed'
                                                                : 'text-gray-600 hover:text-error-600 hover:bg-error-50',
                                                        )}
                                                        aria-label={`Remove shadow layer ${index + 1}`}
                                                    >
                                                        <Trash className="w-3.5 h-3.5" weight="duotone" />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Color & Opacity */}
                                            <div className="flex flex-wrap items-center gap-2">
                                                <ColorField
                                                    label={`Shadow color for layer ${index + 1}`}
                                                    value={layer.color}
                                                    onChange={(color) => updateLayer(layer.id, { color })}
                                                    inputClassName="w-24"
                                                />
                                                <div className="flex items-center gap-1 flex-1 basis-40 min-w-0">
                                                    <span className="text-xs text-gray-600 shrink-0">Opacity</span>
                                                    <input
                                                        type="range"
                                                        min={0}
                                                        max={100}
                                                        value={layer.opacity}
                                                        onChange={(e) =>
                                                            updateLayer(layer.id, { opacity: parseInt(e.target.value) })
                                                        }
                                                        aria-label={`Opacity for layer ${index + 1}`}
                                                        className="flex-1 min-w-0 h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                                    />
                                                    <span className="text-xs text-gray-600 w-8 text-right tabular-nums">
                                                        {layer.opacity}%
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Sliders */}
                                            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                                <div className="space-y-1">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs text-gray-600">X offset</span>
                                                        <span className="text-xs text-gray-600 tabular-nums">
                                                            {layer.horizontalOffset}px
                                                        </span>
                                                    </div>
                                                    <input
                                                        type="range"
                                                        min={-50}
                                                        max={50}
                                                        value={layer.horizontalOffset}
                                                        onChange={(e) =>
                                                            updateLayer(layer.id, {
                                                                horizontalOffset: parseInt(e.target.value),
                                                            })
                                                        }
                                                        aria-label={`Horizontal offset for layer ${index + 1}`}
                                                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs text-gray-600">Y offset</span>
                                                        <span className="text-xs text-gray-600 tabular-nums">
                                                            {layer.verticalOffset}px
                                                        </span>
                                                    </div>
                                                    <input
                                                        type="range"
                                                        min={-50}
                                                        max={50}
                                                        value={layer.verticalOffset}
                                                        onChange={(e) =>
                                                            updateLayer(layer.id, {
                                                                verticalOffset: parseInt(e.target.value),
                                                            })
                                                        }
                                                        aria-label={`Vertical offset for layer ${index + 1}`}
                                                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs text-gray-600">Blur</span>
                                                        <span className="text-xs text-gray-600 tabular-nums">
                                                            {layer.blur}px
                                                        </span>
                                                    </div>
                                                    <input
                                                        type="range"
                                                        min={0}
                                                        max={100}
                                                        value={layer.blur}
                                                        onChange={(e) =>
                                                            updateLayer(layer.id, { blur: parseInt(e.target.value) })
                                                        }
                                                        aria-label={`Blur for layer ${index + 1}`}
                                                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs text-gray-600">Spread</span>
                                                        <span className="text-xs text-gray-600 tabular-nums">
                                                            {layer.spread}px
                                                        </span>
                                                    </div>
                                                    <input
                                                        type="range"
                                                        min={-50}
                                                        max={50}
                                                        value={layer.spread}
                                                        onChange={(e) =>
                                                            updateLayer(layer.id, { spread: parseInt(e.target.value) })
                                                        }
                                                        aria-label={`Spread for layer ${index + 1}`}
                                                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                                    />
                                                </div>
                                            </div>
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
                                    <span className="text-primary-400">box-shadow</span>
                                    <span className="text-gray-400">: </span>
                                    <span className="text-success-600 break-all">{shadowCss}</span>
                                    <span className="text-gray-400">;</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
