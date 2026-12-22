'use client';

import { useState, useCallback, useId, useMemo, useEffect } from 'react';
import { ArrowsOut, CornersIn } from '@phosphor-icons/react/dist/ssr';
import { Choices } from '@/components/tools/spread';
import { ColorField } from '@/features/box-shadow/components/css-fields';
import { CssSheet, Group, SliderRow } from '@/features/box-shadow/components/css-sheet';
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

const RADIAL_SHAPES = [
    { value: 'circle', label: 'Circle' },
    { value: 'ellipse', label: 'Ellipse' },
] as const;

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
        name: 'Purple haze',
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
        name: 'Northern lights',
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
        name: 'Cotton candy',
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
        name: 'Rainbow conic',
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
    const groupName = useId();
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
                <button
                    type="button"
                    onClick={() => setIsFullScreen(false)}
                    autoFocus
                    className="btn-secondary absolute top-4 right-4"
                >
                    <CornersIn weight="bold" className="size-4" />
                    Exit full screen
                </button>
            </div>
        );
    }

    return (
        <CssSheet
            code={fullCss}
            stageClassName="min-h-80"
            stageStyle={{ background: gradientCss }}
            preview={
                <button
                    type="button"
                    onClick={() => setIsFullScreen(true)}
                    className="btn-secondary absolute bottom-4 left-4"
                    aria-label="Show gradient full screen"
                >
                    <ArrowsOut className="size-4" weight="bold" />
                    Full screen
                </button>
            }
            extra={
                <Group title="Preset gradients">
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {PRESET_GRADIENTS.map((preset) => (
                            <button
                                key={preset.name}
                                type="button"
                                onClick={() => applyPreset(preset)}
                                className="group flex cursor-pointer flex-col items-start gap-1"
                            >
                                <span
                                    aria-hidden="true"
                                    className="h-11 w-24 rounded-md transition-transform group-hover:-translate-y-0.5"
                                    style={{ background: buildGradientCss(preset.state) }}
                                />
                                <span className="link-action">{preset.name}</span>
                            </button>
                        ))}
                    </div>
                </Group>
            }
        >
            <Choices
                legend="Gradient type"
                showLegend
                name={`${groupName}type`}
                value={state.type}
                options={GRADIENT_TYPES}
                onChange={(type) => updateState({ type })}
            />

            {(state.type === 'linear' || state.type === 'conic') && (
                <div>
                    <SliderRow
                        label="Angle"
                        aria-label="Gradient angle"
                        shown={`${state.angle}°`}
                        value={state.angle}
                        min={0}
                        max={360}
                        onChange={(angle) => updateState({ angle })}
                    />
                    <div className="mt-1 flex flex-wrap gap-x-4">
                        {PRESET_ANGLES.map((a) => (
                            <button
                                key={a}
                                type="button"
                                onClick={() => updateState({ angle: a })}
                                aria-pressed={state.angle === a}
                                className="link-action"
                            >
                                {a}°
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {state.type === 'radial' && (
                <Choices
                    legend="Shape"
                    showLegend
                    name={`${groupName}shape`}
                    value={state.radialShape}
                    options={RADIAL_SHAPES}
                    onChange={(radialShape) => updateState({ radialShape })}
                />
            )}

            {state.type !== 'linear' &&
                (
                    [
                        ['X', 'radialPositionX'],
                        ['Y', 'radialPositionY'],
                    ] as const
                ).map(([axis, key]) => (
                    <SliderRow
                        key={key}
                        label={`Center ${axis}`}
                        aria-label={`Center position ${axis}`}
                        shown={`${state[key]}%`}
                        value={state[key]}
                        min={0}
                        max={100}
                        onChange={(value) => updateState({ [key]: value })}
                    />
                ))}

            <button type="button" onClick={handleRandomGradient} className="link-action">
                Random
            </button>

            <section className="space-y-4 border-t border-dashed border-gray-300 pt-4">
                <h2 className="text-lg font-semibold text-ink">Color stops</h2>
                <StopBar
                    stops={state.colorStops}
                    stopList={buildStopList(state.colorStops)}
                    onMove={(id, position) => updateColorStop(id, { position })}
                    onAdd={addColorStop}
                />
                <p className="text-gray-600">Drag a handle to move a stop, or click the bar to add one</p>
                <div className="flex flex-col gap-4">
                    {state.colorStops.map((stop, index) => (
                        <div key={stop.id} style={{ order: stopRanks.get(stop.id) }} className="space-y-2">
                            <div className="flex items-center justify-between gap-3">
                                <ColorField
                                    label={`Color of stop ${index + 1}`}
                                    value={stop.color}
                                    onChange={(color) => updateColorStop(stop.id, { color })}
                                    inputClassName="w-28"
                                />
                                {state.colorStops.length > 2 && (
                                    <button
                                        type="button"
                                        onClick={() => removeColorStop(stop.id)}
                                        aria-label={`Remove stop ${index + 1}`}
                                        className="link-action"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                            <SliderRow
                                label="Position"
                                aria-label={`Position of stop ${index + 1}`}
                                shown={`${stop.position}%`}
                                value={stop.position}
                                min={0}
                                max={100}
                                onChange={(position) => updateColorStop(stop.id, { position })}
                            />
                        </div>
                    ))}
                </div>
                <button type="button" onClick={() => addColorStop()} className="btn-secondary">
                    Add stop
                </button>
            </section>
        </CssSheet>
    );
}
