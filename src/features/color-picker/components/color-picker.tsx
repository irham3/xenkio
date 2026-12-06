'use client';

import { useState, useSyncExternalStore } from 'react';
import { useColorPicker } from '../hooks/use-color-picker';
import { PRESET_COLORS } from '../constants';
import { normalizeHex, rgbToCmyk, rgbToHsv, rgbToOklch } from '../lib/color-utils';
import { ImageSampler } from './image-sampler';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Copy, Check, Eyedropper, Palette } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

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
    const hexString = color.hex;
    const rgbString = `rgb(${r}, ${g}, ${b})`;
    const hslString = `hsl(${color.hsl.h}, ${color.hsl.s}%, ${color.hsl.l}%)`;
    const oklch = rgbToOklch(r, g, b);
    const hsv = rgbToHsv(r, g, b);
    const cmyk = rgbToCmyk(r, g, b);
    const extraFormats = [
        { label: 'OKLCH', value: `oklch(${oklch.l.toFixed(4)} ${oklch.c.toFixed(4)} ${oklch.h.toFixed(2)})` },
        { label: 'HSV', value: `hsv(${Math.round(hsv.h) % 360}, ${Math.round(hsv.s)}%, ${Math.round(hsv.v)}%)` },
        {
            label: 'CMYK',
            value: `cmyk(${Math.round(cmyk.c)}%, ${Math.round(cmyk.m)}%, ${Math.round(cmyk.y)}%, ${Math.round(cmyk.k)}%)`,
        },
    ];

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-5 gap-0">
                    {/* LEFT PANEL: Color Selection */}
                    <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-6">
                            {/* Color Preview with Native Picker */}
                            <div className="space-y-3">
                                <Label className="text-sm font-semibold text-ink">Selected color</Label>
                                <div className="relative w-full h-32 rounded-xl border border-gray-200 overflow-hidden group focus-within:ring-2 focus-within:ring-gray-800">
                                    <div
                                        className="absolute inset-0 transition-colors duration-300"
                                        style={{ backgroundColor: color.hex }}
                                    />
                                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 bg-black/10">
                                        <div className="flex items-center gap-2 px-3 py-1.5 bg-surface/90 rounded-full">
                                            <Palette className="w-4 h-4" />
                                            <span className="text-sm font-medium">Click to pick</span>
                                        </div>
                                    </div>
                                    <input
                                        type="color"
                                        value={color.hex}
                                        onChange={(e) => updateFromHex(e.target.value)}
                                        aria-label="Open the color picker"
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    />
                                </div>
                                {hasEyeDropper && (
                                    <Button variant="outline" className="w-full gap-2" onClick={handleEyeDropper}>
                                        <Eyedropper className="w-4 h-4" weight="duotone" />
                                        Pick from screen
                                    </Button>
                                )}
                                <ImageSampler onPick={selectColor} />
                            </div>

                            {/* HEX Input */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">HEX code</Label>
                                <div className="flex gap-2">
                                    <Input
                                        value={hexDraft ?? color.hex}
                                        onChange={(e) => handleHexInputChange(e.target.value.toUpperCase())}
                                        onBlur={() => setHexDraft(null)}
                                        aria-label="HEX code"
                                        spellCheck={false}
                                        placeholder="#000000"
                                        className="font-mono text-sm uppercase bg-gray-50 focus:bg-surface"
                                        maxLength={7}
                                    />
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        onClick={() => handleCopy('hex', hexString)}
                                        aria-label="Copy HEX"
                                        className={cn(
                                            'shrink-0 transition-colors',
                                            copiedFormat === 'hex' &&
                                                'text-success-600 border-success-500 bg-success-50',
                                        )}
                                    >
                                        {copiedFormat === 'hex' ? (
                                            <Check className="w-4 h-4" weight="duotone" />
                                        ) : (
                                            <Copy className="w-4 h-4" weight="duotone" />
                                        )}
                                    </Button>
                                </div>
                            </div>

                            {/* Preset Colors */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Preset colors</Label>
                                <div className="grid grid-cols-6 gap-2">
                                    {PRESET_COLORS.map((presetHex) => (
                                        <button
                                            key={presetHex}
                                            onClick={() => selectColor(presetHex)}
                                            aria-label={`Select color ${presetHex}`}
                                            className={cn(
                                                'w-full aspect-square rounded-lg border-2 transition duration-200',
                                                color.hex === presetHex
                                                    ? 'border-gray-800 ring-2 ring-gray-800/20'
                                                    : 'border-gray-200 hover:border-gray-300',
                                            )}
                                            style={{ backgroundColor: presetHex }}
                                            title={presetHex}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Recent Colors */}
                            {recentColors.length > 0 && (
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold text-ink flex items-center gap-2">
                                        <Palette className="w-4 h-4" weight="duotone" />
                                        Recent colors
                                    </Label>
                                    <div className="flex flex-wrap gap-2">
                                        {recentColors.map((recentHex, index) => (
                                            <button
                                                key={`${recentHex}-${index}`}
                                                onClick={() => updateFromHex(recentHex)}
                                                aria-label={`Select recent color ${recentHex}`}
                                                className={cn(
                                                    'w-11 h-11 rounded-md border-2 transition duration-200',
                                                    color.hex === recentHex
                                                        ? 'border-gray-800'
                                                        : 'border-gray-200 hover:border-gray-300',
                                                )}
                                                style={{ backgroundColor: recentHex }}
                                                title={recentHex}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* RIGHT PANEL: Color Values */}
                    <div className="lg:col-span-3 p-5 lg:p-6 bg-gray-50/50 flex flex-col border-l border-gray-100">
                        <div className="space-y-6">
                            {/* RGB Controls */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-semibold text-ink">RGB</Label>
                                    <Button
                                        variant="ghost"
                                        onClick={() => handleCopy('rgb', rgbString)}
                                        className={cn(
                                            'h-11 text-xs gap-1.5',
                                            copiedFormat === 'rgb' && 'text-success-600',
                                        )}
                                    >
                                        {copiedFormat === 'rgb' ? (
                                            <Check className="w-3 h-3" weight="duotone" />
                                        ) : (
                                            <Copy className="w-3 h-3" weight="duotone" />
                                        )}
                                        {rgbString}
                                    </Button>
                                </div>
                                <div className="grid grid-cols-3 gap-3">
                                    {(['r', 'g', 'b'] as const).map((channel) => (
                                        <div key={channel} className="space-y-1">
                                            <Label className="text-xs font-medium text-gray-600">
                                                {channel.toUpperCase()}
                                            </Label>
                                            <Input
                                                type="number"
                                                aria-label={`${channel === 'r' ? 'Red' : channel === 'g' ? 'Green' : 'Blue'} value`}
                                                min={0}
                                                max={255}
                                                value={color.rgb[channel]}
                                                onChange={(e) =>
                                                    handleRgbChange(
                                                        channel,
                                                        Math.min(255, Math.max(0, parseInt(e.target.value) || 0)),
                                                    )
                                                }
                                                className="h-9 bg-surface text-center font-mono text-sm"
                                            />
                                        </div>
                                    ))}
                                </div>
                                <div className="grid grid-cols-3 gap-3">
                                    {(['r', 'g', 'b'] as const).map((channel) => (
                                        <input
                                            key={`slider-${channel}`}
                                            type="range"
                                            min={0}
                                            max={255}
                                            value={color.rgb[channel]}
                                            onChange={(e) => handleRgbChange(channel, parseInt(e.target.value))}
                                            aria-label={`${channel === 'r' ? 'Red' : channel === 'g' ? 'Green' : 'Blue'} channel slider`}
                                            className={cn(
                                                'w-full h-2 rounded-lg appearance-none cursor-pointer',
                                                channel === 'r' && 'accent-red-500',
                                                channel === 'g' && 'accent-green-500',
                                                channel === 'b' && 'accent-primary',
                                            )}
                                            style={{
                                                background:
                                                    channel === 'r'
                                                        ? `linear-gradient(to right, rgb(0, ${color.rgb.g}, ${color.rgb.b}), rgb(255, ${color.rgb.g}, ${color.rgb.b}))`
                                                        : channel === 'g'
                                                          ? `linear-gradient(to right, rgb(${color.rgb.r}, 0, ${color.rgb.b}), rgb(${color.rgb.r}, 255, ${color.rgb.b}))`
                                                          : `linear-gradient(to right, rgb(${color.rgb.r}, ${color.rgb.g}, 0), rgb(${color.rgb.r}, ${color.rgb.g}, 255))`,
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* HSL Controls */}
                            <div className="space-y-3 pt-4 border-t border-gray-200">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-semibold text-ink">HSL</Label>
                                    <Button
                                        variant="ghost"
                                        onClick={() => handleCopy('hsl', hslString)}
                                        className={cn(
                                            'h-11 text-xs gap-1.5',
                                            copiedFormat === 'hsl' && 'text-success-600',
                                        )}
                                    >
                                        {copiedFormat === 'hsl' ? (
                                            <Check className="w-3 h-3" weight="duotone" />
                                        ) : (
                                            <Copy className="w-3 h-3" weight="duotone" />
                                        )}
                                        {hslString}
                                    </Button>
                                </div>
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="space-y-1">
                                        <Label className="text-xs font-medium text-gray-600">H</Label>
                                        <Input
                                            type="number"
                                            aria-label="Hue value"
                                            min={0}
                                            max={360}
                                            step="any"
                                            value={color.hsl.h}
                                            onChange={(e) =>
                                                handleHslChange(
                                                    'h',
                                                    Math.min(360, Math.max(0, parseFloat(e.target.value) || 0)),
                                                )
                                            }
                                            className="h-9 bg-surface text-center font-mono text-sm"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-xs font-medium text-gray-600">S</Label>
                                        <Input
                                            type="number"
                                            aria-label="Saturation value"
                                            min={0}
                                            max={100}
                                            step="any"
                                            value={color.hsl.s}
                                            onChange={(e) =>
                                                handleHslChange(
                                                    's',
                                                    Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)),
                                                )
                                            }
                                            className="h-9 bg-surface text-center font-mono text-sm"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-xs font-medium text-gray-600">L</Label>
                                        <Input
                                            type="number"
                                            aria-label="Lightness value"
                                            min={0}
                                            max={100}
                                            step="any"
                                            value={color.hsl.l}
                                            onChange={(e) =>
                                                handleHslChange(
                                                    'l',
                                                    Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)),
                                                )
                                            }
                                            className="h-9 bg-surface text-center font-mono text-sm"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <input
                                        type="range"
                                        min={0}
                                        max={360}
                                        value={color.hsl.h}
                                        onChange={(e) => handleHslChange('h', parseInt(e.target.value))}
                                        aria-label="Hue slider"
                                        className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                                        style={{
                                            background:
                                                'linear-gradient(to right, hsl(0, 100%, 50%), hsl(60, 100%, 50%), hsl(120, 100%, 50%), hsl(180, 100%, 50%), hsl(240, 100%, 50%), hsl(300, 100%, 50%), hsl(360, 100%, 50%))',
                                        }}
                                    />
                                    <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        value={color.hsl.s}
                                        onChange={(e) => handleHslChange('s', parseInt(e.target.value))}
                                        aria-label="Saturation slider"
                                        className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                                        style={{
                                            background: `linear-gradient(to right, hsl(${color.hsl.h}, 0%, ${color.hsl.l}%), hsl(${color.hsl.h}, 100%, ${color.hsl.l}%))`,
                                        }}
                                    />
                                    <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        value={color.hsl.l}
                                        onChange={(e) => handleHslChange('l', parseInt(e.target.value))}
                                        aria-label="Lightness slider"
                                        className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                                        style={{
                                            background: `linear-gradient(to right, hsl(${color.hsl.h}, ${color.hsl.s}%, 0%), hsl(${color.hsl.h}, ${color.hsl.s}%, 50%), hsl(${color.hsl.h}, ${color.hsl.s}%, 100%))`,
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Other formats */}
                            <ul className="space-y-2 pt-4 border-t border-gray-200">
                                {extraFormats.map(({ label, value }) => (
                                    <li key={label} className="flex items-center justify-between gap-3">
                                        <span className="text-sm font-semibold text-ink">{label}</span>
                                        <Button
                                            variant="ghost"
                                            onClick={() => handleCopy(label, value)}
                                            aria-label={`Copy ${value}`}
                                            className={cn(
                                                'h-auto min-w-0 min-h-11 whitespace-normal text-right font-mono text-xs gap-1.5',
                                                copiedFormat === label && 'text-success-600',
                                            )}
                                        >
                                            {copiedFormat === label ? (
                                                <Check className="w-3 h-3 shrink-0" weight="duotone" />
                                            ) : (
                                                <Copy className="w-3 h-3 shrink-0" weight="duotone" />
                                            )}
                                            {value}
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                            <p className="text-xs text-gray-600">
                                CMYK is a formula conversion without a print color profile
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
