'use client';

import { useState, useSyncExternalStore } from 'react';
import { useColorPicker } from '../hooks/use-color-picker';
import { PRESET_COLORS } from '../constants';
import { getContrastColor, normalizeHex, rgbToCmyk, rgbToHsv, rgbToOklch } from '../lib/color-utils';
import { ImageSampler } from './image-sampler';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Swatches } from '@/features/box-shadow/components/css-sheet';
import { Slider } from '@/components/ui/slider';

declare global {
    interface Window {
        EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
    }
}

const subscribeNever = () => () => {};

export function ColorPicker() {
    const { color, recentColors, updateFromHex, updateFromRgb, updateFromHsl, addToRecent, copyToClipboard } =
        useColorPicker();

    const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
    // Non-null only while the HEX field is being edited.
    const [hexDraft, setHexDraft] = useState<string | null>(null);
    const hasEyeDropper = useSyncExternalStore(
        subscribeNever,
        () => 'EyeDropper' in window,
        () => false,
    );

    const handleHexInputChange = (value: string) => {
        setHexDraft(value);
        const hex = normalizeHex(value);
        if (hex) updateFromHex(hex);
    };

    const handleCopy = async (format: string, value: string) => {
        const success = await copyToClipboard(value);
        if (success) {
            addToRecent(color.hex);
            setCopiedFormat(format);
            setTimeout(() => setCopiedFormat(null), 2000);
        } else {
            toast.error('Could not copy to the clipboard');
        }
    };

    const selectColor = (hex: string) => {
        updateFromHex(hex);
        addToRecent(hex);
    };

    const handleEyeDropper = async () => {
        if (!window.EyeDropper) return;
        try {
            const { sRGBHex } = await new window.EyeDropper().open();
            const hex = normalizeHex(sRGBHex);
            if (hex) selectColor(hex);
        } catch (error) {
            // Pressing Escape rejects with AbortError.
            if (!(error instanceof DOMException && error.name === 'AbortError')) {
                toast.error('The screen color picker failed');
            }
        }
    };

    const handleRgbChange = (channel: 'r' | 'g' | 'b', value: number) => {
        const newRgb = { ...color.rgb, [channel]: value };
        updateFromRgb(newRgb.r, newRgb.g, newRgb.b);
    };

    const handleHslChange = (channel: 'h' | 's' | 'l', value: number) => {
        const newHsl = { ...color.hsl, [channel]: value };
        updateFromHsl(newHsl.h, newHsl.s, newHsl.l);
    };

    const { r, g, b } = color.rgb;
    const oklch = rgbToOklch(r, g, b);
    const hsv = rgbToHsv(r, g, b);
    const cmyk = rgbToCmyk(r, g, b);
    const formats = [
        { key: 'hex', label: 'HEX', value: color.hex },
        { key: 'rgb', label: 'RGB', value: `rgb(${r}, ${g}, ${b})` },
        { key: 'hsl', label: 'HSL', value: `hsl(${color.hsl.h}, ${color.hsl.s}%, ${color.hsl.l}%)` },
        {
            key: 'OKLCH',
            label: 'OKLCH',
            value: `oklch(${oklch.l.toFixed(4)} ${oklch.c.toFixed(4)} ${oklch.h.toFixed(2)})`,
        },
        {
            key: 'HSV',
            label: 'HSV',
            value: `hsv(${Math.round(hsv.h) % 360}, ${Math.round(hsv.s)}%, ${Math.round(hsv.v)}%)`,
        },
        {
            key: 'CMYK',
            label: 'CMYK',
            value: `cmyk(${Math.round(cmyk.c)}%, ${Math.round(cmyk.m)}%, ${Math.round(cmyk.y)}%, ${Math.round(cmyk.k)}%)`,
        },
    ];
    const onColor = getContrastColor(color.hex) === 'white' ? 'text-white' : 'text-[#0a1a2a]';

    const channelRow = (
        label: string,
        name: string,
        value: number,
        max: number,
        onChange: (value: number) => void,
        track?: string,
    ) => (
        <div key={name} className="grid grid-cols-[1.5rem_1fr_6rem] items-center gap-4">
            <span className="font-medium text-ink">{label}</span>
            {track ? (
                <input
                    type="range"
                    min={0}
                    max={max}
                    value={value}
                    onChange={(e) => onChange(parseInt(e.target.value))}
                    aria-label={`${name} channel slider`}
                    className="h-3 w-full cursor-pointer appearance-auto accent-primary"
                    style={{ accentColor: color.hex }}
                />
            ) : (
                <Slider
                    min={0}
                    max={max}
                    value={[value]}
                    onValueChange={([v]) => onChange(v)}
                    aria-label={`${name} slider`}
                />
            )}
            <input
                type="number"
                aria-label={`${name} value`}
                min={0}
                max={max}
                step={track ? undefined : 'any'}
                value={value}
                onChange={(e) => onChange(Math.min(max, Math.max(0, parseFloat(e.target.value) || 0)))}
                className="field px-2 text-center font-mono"
            />
        </div>
    );

    return (
        <div className="space-y-8">
            <div className="-mx-4 -mt-4 sm:-mx-7 sm:-mt-7">
                <label className="theme-fixed relative flex min-h-72 cursor-pointer flex-col justify-end p-5 sm:p-8">
                    <span
                        aria-hidden="true"
                        className="absolute inset-0 transition-colors duration-300"
                        style={{ backgroundColor: color.hex }}
                    />
                    <input
                        type="color"
                        value={color.hex}
                        onChange={(e) => updateFromHex(e.target.value)}
                        aria-label="Open the color picker"
                        className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                    />
                    <span className={cn('relative text-4xl font-semibold tracking-tight sm:text-6xl', onColor)}>
                        {color.hex}
                    </span>
                    <span className={cn('relative mt-2 underline-offset-4 peer-focus-visible:underline', onColor)}>
                        Click the color to change it
                    </span>
                </label>
            </div>

            <div className="grid gap-x-12 gap-y-8 min-[54rem]:grid-cols-2">
                <div className="min-w-0 space-y-4">
                    <label className="block space-y-1">
                        <span className="text-ink">HEX code</span>
                        <input
                            value={hexDraft ?? color.hex}
                            onChange={(e) => handleHexInputChange(e.target.value.toUpperCase())}
                            onBlur={() => setHexDraft(null)}
                            aria-label="HEX code"
                            spellCheck={false}
                            placeholder="#000000"
                            className="field font-mono uppercase"
                            maxLength={7}
                        />
                    </label>
                    <ul>
                        {formats.map(({ key, label, value }) => (
                            <li
                                key={key}
                                className="flex items-center justify-between gap-3 border-b border-dashed border-gray-300 py-1"
                            >
                                <span className="w-16 shrink-0 text-ink">{label}</span>
                                <span className="min-w-0 flex-1 font-mono break-words text-ink">{value}</span>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(key, value)}
                                    aria-label={key === 'hex' ? 'Copy HEX' : `Copy ${value}`}
                                    className="link-action shrink-0"
                                >
                                    {copiedFormat === key ? 'Copied' : 'Copy'}
                                </button>
                            </li>
                        ))}
                    </ul>
                    <p className="text-gray-600">CMYK is a formula conversion without a print color profile</p>
                </div>

                <div className="min-w-0 space-y-6">
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold text-ink">RGB</h2>
                        {(
                            [
                                ['r', 'Red'],
                                ['g', 'Green'],
                                ['b', 'Blue'],
                            ] as const
                        ).map(([channel, name]) =>
                            channelRow(
                                channel.toUpperCase(),
                                name,
                                color.rgb[channel],
                                255,
                                (v) => handleRgbChange(channel, Math.round(v)),
                                'native',
                            ),
                        )}
                    </section>
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold text-ink">HSL</h2>
                        {(
                            [
                                ['h', 'Hue', 360],
                                ['s', 'Saturation', 100],
                                ['l', 'Lightness', 100],
                            ] as const
                        ).map(([channel, name, max]) =>
                            channelRow(channel.toUpperCase(), name, color.hsl[channel], max, (v) =>
                                handleHslChange(channel, v),
                            ),
                        )}
                    </section>
                </div>
            </div>

            <div className="grid gap-x-12 gap-y-6 border-t border-dashed border-gray-300 pt-6 min-[54rem]:grid-cols-2">
                <section className="space-y-3">
                    <h2 className="text-lg font-semibold text-ink">Preset colors</h2>
                    <Swatches
                        colors={PRESET_COLORS}
                        value={color.hex}
                        onPick={selectColor}
                        label={(hex) => `Select color ${hex}`}
                    />
                    {recentColors.length > 0 && (
                        <>
                            <h2 className="text-lg font-semibold text-ink">Recent colors</h2>
                            <Swatches
                                colors={recentColors}
                                value={color.hex}
                                onPick={updateFromHex}
                                label={(hex) => `Select recent color ${hex}`}
                            />
                        </>
                    )}
                </section>
                <section className="space-y-3">
                    <h2 className="text-lg font-semibold text-ink">Take a color from somewhere else</h2>
                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                        {hasEyeDropper && (
                            <button type="button" className="btn-secondary" onClick={handleEyeDropper}>
                                Pick from screen
                            </button>
                        )}
                    </div>
                    <ImageSampler onPick={selectColor} />
                </section>
            </div>
        </div>
    );
}
