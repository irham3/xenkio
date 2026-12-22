'use client';

import { useState, useCallback, useMemo } from 'react';
import { Switch } from '@/components/ui/switch';
import { ColorField, hexToRgba } from '@/features/box-shadow/components/css-fields';
import { CssSheet, Group, PresetRow, SliderRow } from '@/features/box-shadow/components/css-sheet';
import { cn } from '@/lib/utils';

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
        <CssSheet
            code={glassCss}
            stageClassName="theme-fixed items-center justify-center overflow-hidden"
            stageStyle={{ background: currentBg }}
            preview={
                <>
                    {/* Something behind the glass, so the blur has work to do. */}
                    <div aria-hidden="true" className="absolute inset-0">
                        <span className="absolute top-[14%] left-[12%] size-32 rounded-full bg-white/40" />
                        <span className="absolute right-[14%] bottom-[16%] size-24 rounded-full bg-[#ffe08a]/70" />
                        <span className="absolute top-[24%] right-[24%] size-16 rotate-45 rounded-lg bg-[#ff8a6b]/60" />
                        <span className="absolute bottom-[22%] left-[24%] size-20 rounded-full bg-[#4fe0c0]/50" />
                    </div>
                    <div className="relative h-52 w-72 max-w-full transition-colors duration-200" style={glassStyle} />
                </>
            }
            extra={
                <Group title="Presets">
                    <PresetRow
                        names={PRESET_GLASSES.map((preset) => preset.name)}
                        onPick={(index) => applyPreset(PRESET_GLASSES[index])}
                    />
                </Group>
            }
        >
            <Group title="Glass color">
                <ColorField
                    label="Glass color"
                    value={config.glassColor}
                    onChange={(color) => updateConfig('glassColor', color)}
                />
            </Group>

            <div className="space-y-4">
                {(
                    [
                        ['Blur', 'Blur amount', 'blur', 0, 50, 'px'],
                        ['Opacity', 'Glass opacity', 'opacity', 0, 100, '%'],
                        ['Saturation', 'Backdrop saturation', 'saturation', 100, 200, '%'],
                        ['Border opacity', 'Border opacity', 'borderOpacity', 0, 100, '%'],
                        ['Border radius', 'Border radius', 'borderRadius', 0, 40, 'px'],
                    ] as const
                ).map(([label, aria, key, min, max, unit]) => (
                    <SliderRow
                        key={key}
                        label={label}
                        aria-label={aria}
                        shown={`${config[key]}${unit}`}
                        value={config[key]}
                        min={min}
                        max={max}
                        onChange={(value) => updateConfig(key, value)}
                    />
                ))}
            </div>

            <button type="button" onClick={handleRandom} className="link-action">
                Random
            </button>

            <Group title="Background">
                <div className="flex flex-wrap">
                    {BACKGROUND_PRESETS.map((bg, i) => {
                        const active = !useCustomBg && i === backgroundIndex;
                        return (
                            <button
                                key={bg}
                                type="button"
                                onClick={() => {
                                    setBackgroundIndex(i);
                                    setUseCustomBg(false);
                                }}
                                aria-label={`Background preset ${i + 1}`}
                                aria-pressed={active}
                                className="flex size-12 cursor-pointer items-center justify-center"
                            >
                                <span
                                    className={cn(
                                        'size-9 rounded-full',
                                        active && 'outline-2 outline-offset-2 outline-(--color-ink)',
                                    )}
                                    style={{ background: bg }}
                                />
                            </button>
                        );
                    })}
                </div>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-ink">
                    <Switch checked={useCustomBg} onCheckedChange={setUseCustomBg} />
                    Use my own colors
                </label>
                <div className="grid gap-4 sm:grid-cols-2 min-[54rem]:grid-cols-1">
                    {(
                        [
                            ['Start color', 'start', customColor1, setCustomColor1],
                            ['End color', 'end', customColor2, setCustomColor2],
                        ] as const
                    ).map(([label, edge, value, set]) => (
                        <div key={edge} className="space-y-2">
                            <span className="text-ink">{label}</span>
                            <ColorField
                                label={`Custom background ${edge} color`}
                                value={value}
                                onChange={(color) => {
                                    set(color);
                                    setUseCustomBg(true);
                                }}
                            />
                        </div>
                    ))}
                </div>
            </Group>
        </CssSheet>
    );
}
