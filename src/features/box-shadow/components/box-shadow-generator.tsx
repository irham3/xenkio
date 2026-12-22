'use client';

import { useState, useCallback, useMemo } from 'react';
import { Switch } from '@/components/ui/switch';
import { ColorField, hexToRgba } from './css-fields';
import { CssSheet, Group, PresetRow, SliderRow } from './css-sheet';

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
            { horizontalOffset: 0, verticalOffset: 4, blur: 8, spread: 0, color: '#0278b8', opacity: 20, inset: false },
            {
                horizontalOffset: 0,
                verticalOffset: 8,
                blur: 24,
                spread: 0,
                color: '#0278b8',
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
            { horizontalOffset: 0, verticalOffset: 0, blur: 0, spread: 3, color: '#0278b8', opacity: 50, inset: false },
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
    '#0278b8',
    '#ec4899',
    '#0f766e',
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

    const slider = (
        layer: ShadowLayer,
        index: number,
        [label, aria, key, min, max, unit]: readonly [
            string,
            string,
            'horizontalOffset' | 'verticalOffset' | 'blur' | 'spread' | 'opacity',
            number,
            number,
            string,
        ],
    ) => (
        <SliderRow
            key={key}
            label={label}
            aria-label={`${aria} for layer ${index + 1}`}
            shown={`${layer[key]}${unit}`}
            value={layer[key]}
            min={min}
            max={max}
            onChange={(value) => updateLayer(layer.id, { [key]: value })}
        />
    );

    return (
        <CssSheet
            code={fullCss}
            stageClassName="items-center justify-center"
            stageStyle={{ backgroundColor: bgColor }}
            preview={
                <div
                    className="size-48 rounded-2xl transition-shadow duration-200"
                    style={{ backgroundColor: boxColor, boxShadow: shadowCss }}
                />
            }
            extra={
                <Group title="Presets">
                    <PresetRow
                        names={PRESET_SHADOWS.map((preset) => preset.name)}
                        onPick={(index) => applyPreset(PRESET_SHADOWS[index])}
                    />
                </Group>
            }
        >
            <div className="grid gap-4 sm:grid-cols-2 min-[54rem]:grid-cols-1">
                <div className="space-y-2">
                    <span className="text-ink">Background</span>
                    <ColorField label="Background color" value={bgColor} onChange={setBgColor} />
                </div>
                <div className="space-y-2">
                    <span className="text-ink">Box</span>
                    <ColorField label="Box color" value={boxColor} onChange={setBoxColor} />
                </div>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2">
                <button type="button" onClick={addLayer} className="btn-secondary">
                    Add layer
                </button>
                <button type="button" onClick={handleRandom} className="link-action">
                    Random
                </button>
            </div>

            {layers.map((layer, index) => (
                <section key={layer.id} className="space-y-4 border-t border-dashed border-gray-300 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-x-4">
                        <h2 className="text-lg font-semibold text-ink">Layer {index + 1}</h2>
                        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                            <Switch
                                checked={layer.inset}
                                onCheckedChange={(inset) => updateLayer(layer.id, { inset })}
                            />
                            Inset
                        </label>
                        {layers.length > 1 && (
                            <button
                                type="button"
                                onClick={() => removeLayer(layer.id)}
                                aria-label={`Remove shadow layer ${index + 1}`}
                                className="link-action"
                            >
                                Remove
                            </button>
                        )}
                    </div>
                    <ColorField
                        label={`Shadow color for layer ${index + 1}`}
                        value={layer.color}
                        onChange={(color) => updateLayer(layer.id, { color })}
                    />
                    {(
                        [
                            ['Opacity', 'Opacity', 'opacity', 0, 100, '%'],
                            ['X offset', 'Horizontal offset', 'horizontalOffset', -50, 50, 'px'],
                            ['Y offset', 'Vertical offset', 'verticalOffset', -50, 50, 'px'],
                            ['Blur', 'Blur', 'blur', 0, 100, 'px'],
                            ['Spread', 'Spread', 'spread', -50, 50, 'px'],
                        ] as const
                    ).map((field) => slider(layer, index, field))}
                </section>
            ))}
        </CssSheet>
    );
}
