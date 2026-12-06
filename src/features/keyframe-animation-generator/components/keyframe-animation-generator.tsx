'use client';

import { useState, useCallback, useMemo, useId } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Copy,
    Check,
    Plus,
    Trash,
    Play,
    Pause,
    ArrowsClockwise,
    CaretDown,
    CaretUp,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { NumberField } from '@/features/box-shadow/components/css-fields';
import { midpointOfLargestGap, rankById } from '@/features/gradient-generator/lib/positions';
import { buildKeyframesRule, safeAnimationName } from '../lib/css';
import { AnimationConfig, PresetAnimation } from '../types';
import {
    DEFAULT_CONFIG,
    COMMON_PROPERTIES,
    PRESET_ANIMATIONS,
    EASING_OPTIONS,
    ITERATION_OPTIONS,
    DIRECTION_OPTIONS,
    FILL_MODE_OPTIONS,
} from '../constants';
import { generateCSS, createKeyframe, createProperty } from '../lib/animation';

export function KeyframeAnimationGenerator(): React.ReactElement {
    const [config, setConfig] = useState<AnimationConfig>(DEFAULT_CONFIG);
    const [copied, setCopied] = useState(false);
    const [isPlaying, setIsPlaying] = useState(true);
    const [expandedKeyframes, setExpandedKeyframes] = useState<Set<string>>(
        new Set(config.keyframes.map((kf) => kf.id)),
    );
    const [animKey, setAnimKey] = useState(0);
    const id = useId();
    const propertyListId = `${id}-properties`;
    // Private name: the preview rule is global, so a typed name could override a site animation.
    const previewName = `xk-preview-${id.replace(/[^a-z0-9]/gi, '')}`;

    const generatedCSS = useMemo(() => generateCSS(config), [config]);

    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(generatedCSS);
            setCopied(true);
            toast.success('CSS copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy CSS');
        }
    }, [generatedCSS]);

    const handleRestart = useCallback(() => {
        setAnimKey((key) => key + 1);
    }, []);

    const togglePlay = useCallback(() => {
        setIsPlaying((prev) => !prev);
    }, []);

    const loadPreset = useCallback((preset: PresetAnimation) => {
        setConfig({
            ...preset.config,
            name: preset.name.toLowerCase().replace(/\s+/g, '-'),
        });
        setExpandedKeyframes(new Set(preset.config.keyframes.map((kf) => kf.id)));
        setAnimKey((key) => key + 1);
        setIsPlaying(true);
        toast.success(`Loaded preset: ${preset.name}`);
    }, []);

    const addKeyframe = useCallback(() => {
        const newKf = createKeyframe(midpointOfLargestGap(config.keyframes.map((kf) => kf.offset)));
        setConfig((prev) => ({ ...prev, keyframes: [...prev.keyframes, newKf] }));
        setExpandedKeyframes((prev) => new Set([...prev, newKf.id]));
    }, [config.keyframes]);

    const removeKeyframe = useCallback((id: string) => {
        setConfig((prev) => ({
            ...prev,
            keyframes: prev.keyframes.filter((kf) => kf.id !== id),
        }));
        setExpandedKeyframes((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
        });
    }, []);

    const updateKeyframeOffset = useCallback((id: string, offset: number) => {
        setConfig((prev) => ({
            ...prev,
            keyframes: prev.keyframes.map((kf) => (kf.id === id ? { ...kf, offset } : kf)),
        }));
    }, []);

    const addProperty = useCallback((keyframeId: string) => {
        setConfig((prev) => ({
            ...prev,
            keyframes: prev.keyframes.map((kf) =>
                kf.id === keyframeId ? { ...kf, properties: [...kf.properties, createProperty()] } : kf,
            ),
        }));
    }, []);

    const removeProperty = useCallback((keyframeId: string, propId: string) => {
        setConfig((prev) => ({
            ...prev,
            keyframes: prev.keyframes.map((kf) =>
                kf.id === keyframeId ? { ...kf, properties: kf.properties.filter((p) => p.id !== propId) } : kf,
            ),
        }));
    }, []);

    const updateProperty = useCallback(
        (keyframeId: string, propId: string, field: 'property' | 'value', val: string) => {
            setConfig((prev) => ({
                ...prev,
                keyframes: prev.keyframes.map((kf) =>
                    kf.id === keyframeId
                        ? {
                              ...kf,
                              properties: kf.properties.map((p) => (p.id === propId ? { ...p, [field]: val } : p)),
                          }
                        : kf,
                ),
            }));
        },
        [],
    );

    const toggleKeyframeExpand = useCallback((id: string) => {
        setExpandedKeyframes((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const updateConfig = useCallback(
        <K extends keyof Omit<AnimationConfig, 'keyframes'>>(key: K, value: AnimationConfig[K]) => {
            setConfig((prev) => ({ ...prev, [key]: value }));
        },
        [],
    );

    const sortedKeyframes = useMemo(
        () => [...config.keyframes].sort((a, b) => a.offset - b.offset),
        [config.keyframes],
    );

    const previewStyle: React.CSSProperties = {
        animationName: previewName,
        animationDuration: `${config.duration}s`,
        animationTimingFunction: config.easing,
        animationDelay: `${config.delay}s`,
        animationIterationCount: config.iterations,
        animationDirection: config.direction,
        animationFillMode: config.fillMode,
        animationPlayState: isPlaying ? 'running' : 'paused',
    };

    const keyframeRanks = rankById(config.keyframes, (kf) => kf.offset);
    const outputName = safeAnimationName(config.name);

    return (
        <div className="space-y-6">
            <style>{buildKeyframesRule(previewName, config.keyframes)}</style>
            <datalist id={propertyListId}>
                {COMMON_PROPERTIES.map((p) => (
                    <option key={p} value={p} />
                ))}
            </datalist>

            {/* Preset Animations */}
            <div className="panel p-4">
                <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">Preset animations</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PRESET_ANIMATIONS.map((preset) => (
                        <button
                            key={preset.name}
                            onClick={() => loadPreset(preset)}
                            title={preset.description}
                            className={cn(
                                'text-left px-3 py-2 rounded-md text-xs font-medium border transition-colors',
                                'border-gray-200 bg-surface text-gray-700',
                                'hover:border-gray-400 hover:bg-gray-50',
                            )}
                        >
                            {preset.name}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
                {/* Left: Controls */}
                <div className="min-w-0 space-y-5">
                    {/* Animation Settings */}
                    <div className="panel p-4 space-y-4">
                        <h2 className="text-sm font-semibold text-gray-700">Animation settings</h2>

                        {/* Name */}
                        <div className="space-y-1">
                            <Label className="text-xs text-gray-600">Animation name</Label>
                            <Input
                                value={config.name}
                                onChange={(e) =>
                                    updateConfig(
                                        'name',
                                        e.target.value
                                            .toLowerCase()
                                            .replace(/\s+/g, '-')
                                            .replace(/[^a-z0-9_-]/g, ''),
                                    )
                                }
                                placeholder="my-animation"
                                className="h-8 text-sm"
                                aria-label="Animation name"
                            />
                            {outputName !== config.name && (
                                <p className="text-xs text-gray-600" role="status">
                                    Exported as <code className="font-mono text-gray-700">{outputName}</code> to keep
                                    the CSS valid
                                </p>
                            )}
                        </div>

                        {/* Duration & Delay */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label className="text-xs text-gray-600">
                                    Duration: <span className="font-semibold text-ink">{config.duration}s</span>
                                </Label>
                                <input
                                    type="range"
                                    min="0.1"
                                    max="10"
                                    step="0.1"
                                    aria-label="Duration in seconds"
                                    value={config.duration}
                                    onChange={(e) => updateConfig('duration', parseFloat(e.target.value))}
                                    className="w-full h-1.5 accent-gray-800"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs text-gray-600">
                                    Delay: <span className="font-semibold text-ink">{config.delay}s</span>
                                </Label>
                                <input
                                    type="range"
                                    min="0"
                                    max="5"
                                    step="0.1"
                                    aria-label="Delay in seconds"
                                    value={config.delay}
                                    onChange={(e) => updateConfig('delay', parseFloat(e.target.value))}
                                    className="w-full h-1.5 accent-gray-800"
                                />
                            </div>
                        </div>

                        {/* Easing & Iterations */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label className="text-xs text-gray-600">Easing</Label>
                                <select
                                    aria-label="Easing"
                                    value={config.easing}
                                    onChange={(e) => updateConfig('easing', e.target.value)}
                                    className="field w-full text-xs text-gray-700"
                                >
                                    {EASING_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs text-gray-600">Iterations</Label>
                                <select
                                    aria-label="Iterations"
                                    value={config.iterations}
                                    onChange={(e) => updateConfig('iterations', e.target.value)}
                                    className="field w-full text-xs text-gray-700"
                                >
                                    {ITERATION_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Direction & Fill Mode */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label className="text-xs text-gray-600">Direction</Label>
                                <select
                                    aria-label="Direction"
                                    value={config.direction}
                                    onChange={(e) => {
                                        const option = DIRECTION_OPTIONS.find((o) => o.value === e.target.value);
                                        if (option) updateConfig('direction', option.value);
                                    }}
                                    className="field w-full text-xs text-gray-700"
                                >
                                    {DIRECTION_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs text-gray-600">Fill mode</Label>
                                <select
                                    aria-label="Fill mode"
                                    value={config.fillMode}
                                    onChange={(e) => {
                                        const option = FILL_MODE_OPTIONS.find((o) => o.value === e.target.value);
                                        if (option) updateConfig('fillMode', option.value);
                                    }}
                                    className="field w-full text-xs text-gray-700"
                                >
                                    {FILL_MODE_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Keyframes Editor */}
                    <div className="panel p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-semibold text-gray-700">
                                Keyframes <span className="text-gray-600 font-normal">({config.keyframes.length})</span>
                            </h2>
                            <Button variant="outline" onClick={addKeyframe} className="h-11 text-xs gap-1">
                                <Plus className="w-3 h-3" weight="duotone" />
                                Add keyframe
                            </Button>
                        </div>

                        <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
                            {config.keyframes.map((kf) => (
                                <div
                                    key={kf.id}
                                    style={{ order: keyframeRanks.get(kf.id) }}
                                    className="shrink-0 border border-gray-200 rounded-md overflow-hidden"
                                >
                                    {/* Keyframe Header */}
                                    <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border-b border-gray-200">
                                        <button
                                            onClick={() => toggleKeyframeExpand(kf.id)}
                                            aria-expanded={expandedKeyframes.has(kf.id)}
                                            className="flex items-center gap-1 flex-1 min-w-0"
                                        >
                                            {expandedKeyframes.has(kf.id) ? (
                                                <CaretUp
                                                    className="w-3 h-3 text-gray-600 flex-shrink-0"
                                                    weight="duotone"
                                                />
                                            ) : (
                                                <CaretDown
                                                    className="w-3 h-3 text-gray-600 flex-shrink-0"
                                                    weight="duotone"
                                                />
                                            )}
                                            <span className="text-xs font-semibold text-gray-700 min-w-[32px]">
                                                {kf.offset}%
                                            </span>
                                            <span className="text-xs text-gray-600 truncate">
                                                {kf.properties
                                                    .filter((p) => p.property)
                                                    .map((p) => p.property)
                                                    .join(', ') || 'no properties'}
                                            </span>
                                        </button>
                                        <div className="flex items-center gap-1 flex-shrink-0">
                                            <NumberField
                                                value={kf.offset}
                                                onChange={(value) => updateKeyframeOffset(kf.id, Math.round(value))}
                                                min={0}
                                                max={100}
                                                aria-label="Keyframe position in percent"
                                                className="w-14 h-6 text-xs text-center px-1 py-0"
                                            />
                                            <button
                                                onClick={() => removeKeyframe(kf.id)}
                                                disabled={config.keyframes.length <= 2}
                                                aria-label={`Remove ${kf.offset}% keyframe`}
                                                className={cn(
                                                    'p-1 rounded transition-colors',
                                                    config.keyframes.length <= 2
                                                        ? 'text-gray-300 cursor-not-allowed'
                                                        : 'text-gray-600 hover:text-error-600 hover:bg-error-50',
                                                )}
                                            >
                                                <Trash className="w-3 h-3" weight="duotone" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Keyframe Properties */}
                                    {expandedKeyframes.has(kf.id) && (
                                        <div className="p-3 space-y-2">
                                            {kf.properties.map((prop) => (
                                                <div key={prop.id} className="flex items-center gap-2">
                                                    <div className="relative flex-1 min-w-0">
                                                        <Input
                                                            list={propertyListId}
                                                            aria-label="CSS property"
                                                            spellCheck={false}
                                                            value={prop.property}
                                                            onChange={(e) =>
                                                                updateProperty(
                                                                    kf.id,
                                                                    prop.id,
                                                                    'property',
                                                                    e.target.value,
                                                                )
                                                            }
                                                            placeholder="property"
                                                            className="h-7 text-xs"
                                                        />
                                                    </div>
                                                    <Input
                                                        value={prop.value}
                                                        onChange={(e) =>
                                                            updateProperty(kf.id, prop.id, 'value', e.target.value)
                                                        }
                                                        placeholder="value"
                                                        aria-label={`Value for ${prop.property || 'property'}`}
                                                        spellCheck={false}
                                                        className="h-7 text-xs flex-1 min-w-0"
                                                    />
                                                    <button
                                                        onClick={() => removeProperty(kf.id, prop.id)}
                                                        aria-label={`Remove ${prop.property || 'empty property'}`}
                                                        className="text-gray-600 hover:text-error-600 hover:bg-error-50 p-1 rounded transition-colors flex-shrink-0"
                                                    >
                                                        <Trash className="w-3 h-3" weight="duotone" />
                                                    </button>
                                                </div>
                                            ))}
                                            <Button
                                                variant="ghost"
                                                onClick={() => addProperty(kf.id)}
                                                className="h-6 text-xs text-gray-600 gap-1 px-2"
                                            >
                                                <Plus className="w-3 h-3" weight="duotone" />
                                                Add property
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right: Preview & Output */}
                <div className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                    {/* Live Preview */}
                    <div className="panel overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50">
                            <span className="text-sm font-semibold text-gray-700">Live preview</span>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={togglePlay}
                                    className={cn(
                                        'flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors',
                                        isPlaying
                                            ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                            : 'bg-solid text-white hover:bg-solid-hover',
                                    )}
                                >
                                    {isPlaying ? (
                                        <Pause className="w-3 h-3" weight="duotone" />
                                    ) : (
                                        <Play className="w-3 h-3" weight="duotone" />
                                    )}
                                    {isPlaying ? 'Pause' : 'Play'}
                                </button>
                                <button
                                    onClick={handleRestart}
                                    className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 transition-colors"
                                >
                                    <ArrowsClockwise className="w-3 h-3" weight="duotone" />
                                    Restart
                                </button>
                            </div>
                        </div>

                        {/* Preview Canvas */}
                        <div className="relative h-56 overflow-hidden flex items-center justify-center bg-[linear-gradient(45deg,#f9fafb_25%,transparent_25%),linear-gradient(-45deg,#f9fafb_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f9fafb_75%),linear-gradient(-45deg,transparent_75%,#f9fafb_75%)] bg-[length:20px_20px] bg-[0_0,0_10px,10px_-10px,-10px_0px]">
                            <div
                                key={animKey}
                                className="w-20 h-20 bg-solid rounded-lg flex items-center justify-center text-white text-xs font-medium select-none"
                                style={previewStyle}
                            >
                                Preview
                            </div>
                        </div>

                        {/* Timeline indicator */}
                        <div className="px-4 py-2 border-t border-gray-200 bg-gray-50">
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-600 flex-shrink-0">Timeline</span>
                                <div className="flex-1 relative h-4">
                                    <div className="absolute inset-y-0 left-0 right-0 flex items-center">
                                        <div className="w-full h-0.5 bg-gray-200 rounded" />
                                    </div>
                                    {sortedKeyframes.map((kf) => (
                                        <div
                                            key={kf.id}
                                            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
                                            style={{ left: `${kf.offset}%` }}
                                        >
                                            <div className="w-2.5 h-2.5 rounded-full bg-gray-800 border-2 border-white" />
                                        </div>
                                    ))}
                                </div>
                                <span className="text-xs text-gray-600 flex-shrink-0">{config.duration}s</span>
                            </div>
                        </div>
                    </div>

                    {/* Generated CSS */}
                    <div className="panel overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50">
                            <span className="text-sm font-semibold text-gray-700">Generated CSS</span>
                            <Button onClick={handleCopy} variant="outline" className="h-11 text-xs gap-1.5">
                                {copied ? (
                                    <Check className="w-3 h-3 text-success-600" weight="duotone" />
                                ) : (
                                    <Copy className="w-3 h-3" weight="duotone" />
                                )}
                                {copied ? 'Copied' : 'Copy CSS'}
                            </Button>
                        </div>
                        <pre className="p-4 text-xs text-gray-700 bg-surface overflow-x-auto leading-relaxed font-mono max-h-72 overflow-y-auto whitespace-pre-wrap">
                            {generatedCSS}
                        </pre>
                    </div>
                </div>
            </div>
        </div>
    );
}
