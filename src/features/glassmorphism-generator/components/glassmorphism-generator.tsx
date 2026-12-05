'use client';

import { useState, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Copy, Check, Shuffle, Palette } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { ColorField, hexToRgba } from '@/features/box-shadow/components/css-fields';

interface GlassConfig {
    blur: number;
    opacity: number;
    saturation: number;
    borderOpacity: number;
    glassColor: string;
    borderRadius: number;
}

interface PresetGlass {
    name: string;
    config: Omit<GlassConfig, 'glassColor'>;
}

const PRESET_GLASSES: PresetGlass[] = [
    {
        name: 'Subtle',
        config: { blur: 8, opacity: 15, saturation: 100, borderOpacity: 20, borderRadius: 12 },
    },
    {
        name: 'Light',
        config: { blur: 12, opacity: 25, saturation: 120, borderOpacity: 30, borderRadius: 16 },
    },
    {
        name: 'Medium',
        config: { blur: 16, opacity: 35, saturation: 140, borderOpacity: 35, borderRadius: 16 },
    },
    {
        name: 'Frosted',
        config: { blur: 24, opacity: 20, saturation: 180, borderOpacity: 25, borderRadius: 20 },
    },
    {
        name: 'Heavy',
        config: { blur: 32, opacity: 50, saturation: 160, borderOpacity: 40, borderRadius: 16 },
    },
    {
        name: 'Crystal',
        config: { blur: 40, opacity: 10, saturation: 200, borderOpacity: 50, borderRadius: 24 },
    },
    {
        name: 'Opaque',
        config: { blur: 10, opacity: 60, saturation: 100, borderOpacity: 45, borderRadius: 12 },
    },
    {
        name: 'Soft',
        config: { blur: 20, opacity: 30, saturation: 120, borderOpacity: 15, borderRadius: 20 },
    },
];

const BACKGROUND_PRESETS = [
    'linear-gradient(135deg, #0278B8 0%, #0A1A2A 100%)',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
    'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
    'linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)',
];

const DEFAULT_CONFIG: GlassConfig = {
    blur: 16,
    opacity: 25,
    saturation: 140,
    borderOpacity: 30,
    glassColor: '#ffffff',
    borderRadius: 16,
};

/** Single source for the preview and the copied rule. */
function buildGlassStyle(config: GlassConfig) {
    const filter = `blur(${config.blur}px) saturate(${config.saturation}%)`;
    return {
        background: hexToRgba(config.glassColor, config.opacity),
        backdropFilter: filter,
        WebkitBackdropFilter: filter,
        borderRadius: `${config.borderRadius}px`,
        border: `1px solid ${hexToRgba(config.glassColor, config.borderOpacity)}`,
    };
}

function toDeclarations(style: ReturnType<typeof buildGlassStyle>): [string, string][] {
    // The prefixed property goes first so the standard one wins where both are supported.
    return [
        ['background', style.background],
        ['-webkit-backdrop-filter', style.WebkitBackdropFilter],
        ['backdrop-filter', style.backdropFilter],
        ['border-radius', style.borderRadius],
        ['border', style.border],
    ];
}

export function GlassmorphismGenerator() {
    const [config, setConfig] = useState<GlassConfig>(DEFAULT_CONFIG);
    const [backgroundIndex, setBackgroundIndex] = useState(0);
    const [copied, setCopied] = useState(false);
    const [useCustomBg, setUseCustomBg] = useState(false);
    const [customColor1, setCustomColor1] = useState('#0278B8');
    const [customColor2, setCustomColor2] = useState('#0A1A2A');

    const glassStyle = useMemo(() => buildGlassStyle(config), [config]);
    const declarations = toDeclarations(glassStyle);
    const glassCss = `.glass {\n${declarations.map(([prop, val]) => `  ${prop}: ${val};`).join('\n')}\n}`;
    const customBg = `linear-gradient(135deg, ${customColor1} 0%, ${customColor2} 100%)`;
    const currentBg = useCustomBg ? customBg : BACKGROUND_PRESETS[backgroundIndex];

    const updateConfig = useCallback(<K extends keyof GlassConfig>(key: K, value: GlassConfig[K]): void => {
        setConfig((prev) => ({ ...prev, [key]: value }));
    }, []);

    const handleCopy = useCallback(async (): Promise<void> => {
        try {
            await navigator.clipboard.writeText(glassCss);
            setCopied(true);
            toast.success('CSS copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy CSS');
        }
    }, [glassCss]);

    const handleRandom = useCallback((): void => {
        setConfig((prev) => ({
            ...prev,
            blur: 4 + Math.round(Math.random() * 36),
            opacity: 5 + Math.round(Math.random() * 55),
            saturation: 100 + Math.round(Math.random() * 100),
            borderOpacity: 10 + Math.round(Math.random() * 40),
            borderRadius: 8 + Math.round(Math.random() * 24),
        }));
        setUseCustomBg(false);
        setBackgroundIndex(Math.floor(Math.random() * BACKGROUND_PRESETS.length));
    }, []);

    const applyPreset = useCallback((preset: PresetGlass): void => {
        setConfig((prev) => ({ ...prev, ...preset.config }));
    }, []);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Preview */}
                <div
                    className="w-full flex items-center justify-center rounded-t-2xl relative"
                    style={{ background: currentBg, minHeight: '280px' }}
                >
                    {/* Decorative shapes behind glass */}
                    <div className="absolute inset-0 overflow-hidden pointer-events-none">
                        <div
                            className="absolute w-32 h-32 rounded-full"
                            style={{ background: 'rgba(255,255,255,0.35)', top: '10%', left: '10%' }}
                        />
                        <div
                            className="absolute w-24 h-24 rounded-full"
                            style={{ background: 'rgba(255,255,0,0.3)', bottom: '15%', right: '12%' }}
                        />
                        <div
                            className="absolute w-16 h-16 rounded-lg rotate-45"
                            style={{ background: 'rgba(255,100,100,0.35)', top: '25%', right: '25%' }}
                        />
                        <div
                            className="absolute w-20 h-20 rounded-full"
                            style={{ background: 'rgba(0,255,200,0.3)', bottom: '25%', left: '25%' }}
                        />
                        <div
                            className="absolute w-12 h-12 rounded-full"
                            style={{ background: 'rgba(255,255,255,0.4)', top: '55%', right: '45%' }}
                        />
                    </div>

                    <div className="w-56 h-40 transition-colors duration-200 relative z-10" style={glassStyle} />
                </div>

                <div className="grid lg:grid-cols-5 gap-0">
                    {/* LEFT PANEL: Controls */}
                    <div className="min-w-0 lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-6">
                            {/* Glass Color */}
                            <div className="space-y-3">
                                <Label className="text-sm font-semibold text-ink">Glass color</Label>
                                <ColorField
                                    label="Glass color"
                                    value={config.glassColor}
                                    onChange={(color) => updateConfig('glassColor', color)}
                                    size="sm"
                                />
                            </div>

                            {/* Sliders */}
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-gray-600">Blur</span>
                                        <span className="text-xs text-gray-600 tabular-nums">{config.blur}px</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={50}
                                        value={config.blur}
                                        onChange={(e) => updateConfig('blur', parseInt(e.target.value))}
                                        aria-label="Blur amount"
                                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-gray-600">Opacity</span>
                                        <span className="text-xs text-gray-600 tabular-nums">{config.opacity}%</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        value={config.opacity}
                                        onChange={(e) => updateConfig('opacity', parseInt(e.target.value))}
                                        aria-label="Glass opacity"
                                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-gray-600">Saturation</span>
                                        <span className="text-xs text-gray-600 tabular-nums">{config.saturation}%</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={100}
                                        max={200}
                                        value={config.saturation}
                                        onChange={(e) => updateConfig('saturation', parseInt(e.target.value))}
                                        aria-label="Backdrop saturation"
                                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-gray-600">Border opacity</span>
                                        <span className="text-xs text-gray-600 tabular-nums">
                                            {config.borderOpacity}%
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        value={config.borderOpacity}
                                        onChange={(e) => updateConfig('borderOpacity', parseInt(e.target.value))}
                                        aria-label="Border opacity"
                                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-gray-600">Border radius</span>
                                        <span className="text-xs text-gray-600 tabular-nums">
                                            {config.borderRadius}px
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={40}
                                        value={config.borderRadius}
                                        onChange={(e) => updateConfig('borderRadius', parseInt(e.target.value))}
                                        aria-label="Border radius"
                                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                    />
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-2">
                                <Button variant="outline" onClick={handleRandom} className="flex-1 gap-1.5">
                                    <Shuffle className="w-4 h-4" weight="duotone" />
                                    Random
                                </Button>
                            </div>

                            {/* Background Presets */}
                            <div className="space-y-2 pt-4 border-t border-gray-200">
                                <Label className="text-sm font-semibold text-ink">Background</Label>
                                <div className="grid grid-cols-4 gap-2">
                                    {BACKGROUND_PRESETS.map((bg, i) => (
                                        <button
                                            key={bg}
                                            onClick={() => {
                                                setBackgroundIndex(i);
                                                setUseCustomBg(false);
                                            }}
                                            className={cn(
                                                'aspect-square rounded-lg border-2 transition-colors',
                                                !useCustomBg && i === backgroundIndex
                                                    ? 'border-primary ring-2 ring-primary ring-offset-1'
                                                    : 'border-gray-200 hover:border-gray-300',
                                            )}
                                            style={{ background: bg }}
                                            aria-label={`Background preset ${i + 1}`}
                                            aria-pressed={!useCustomBg && i === backgroundIndex}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Custom Background */}
                            <div className="space-y-3 pt-4 border-t border-gray-200">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-semibold text-ink">Custom background</Label>
                                    <Button
                                        variant={useCustomBg ? 'default' : 'outline'}
                                        onClick={() => setUseCustomBg(!useCustomBg)}
                                        aria-pressed={useCustomBg}
                                        className="h-11 text-xs gap-1.5"
                                    >
                                        <Palette className="w-3 h-3" weight="duotone" />
                                        {useCustomBg ? 'Active' : 'Use custom'}
                                    </Button>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1.5 min-w-0">
                                        <span className="text-xs text-gray-600">Start color</span>
                                        <ColorField
                                            label="Custom background start color"
                                            value={customColor1}
                                            onChange={(color) => {
                                                setCustomColor1(color);
                                                setUseCustomBg(true);
                                            }}
                                            size="sm"
                                        />
                                    </div>
                                    <div className="space-y-1.5 min-w-0">
                                        <span className="text-xs text-gray-600">End color</span>
                                        <ColorField
                                            label="Custom background end color"
                                            value={customColor2}
                                            onChange={(color) => {
                                                setCustomColor2(color);
                                                setUseCustomBg(true);
                                            }}
                                            size="sm"
                                        />
                                    </div>
                                </div>
                                {useCustomBg && (
                                    <div
                                        className="h-8 rounded-lg border-2 border-primary ring-2 ring-primary ring-offset-1"
                                        style={{ background: customBg }}
                                    />
                                )}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT PANEL: Presets & CSS Output */}
                    <div className="min-w-0 lg:col-span-3 p-5 lg:p-6 bg-gray-50/50">
                        <div className="space-y-6">
                            {/* Presets */}
                            <div className="space-y-3">
                                <Label className="text-sm font-semibold text-ink">Presets</Label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    {PRESET_GLASSES.map((preset) => (
                                        <button
                                            key={preset.name}
                                            onClick={() => applyPreset(preset)}
                                            className="relative overflow-hidden rounded-lg border border-gray-200 hover:ring-2 hover:ring-primary hover:ring-offset-1 transition-colors h-16"
                                            style={{ background: currentBg }}
                                            title={preset.name}
                                        >
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <div
                                                    className="w-full h-full flex items-center justify-center"
                                                    style={buildGlassStyle({
                                                        ...preset.config,
                                                        glassColor: config.glassColor,
                                                    })}
                                                >
                                                    <span className="text-xs font-medium text-white drop-shadow-sm">
                                                        {preset.name}
                                                    </span>
                                                </div>
                                            </div>
                                        </button>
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
                                    <div className="text-gray-600">{'.glass {'}</div>
                                    {declarations.map(([prop, val]) => (
                                        <div key={prop} className="pl-4">
                                            <span className="text-primary-400">{prop}</span>
                                            <span className="text-gray-400">: </span>
                                            <span className="text-success-600">{val}</span>
                                            <span className="text-gray-400">;</span>
                                        </div>
                                    ))}
                                    <div className="text-gray-600">{'}'}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
