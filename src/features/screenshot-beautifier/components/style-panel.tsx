'use client';

import { DownloadRows } from '@/components/tools/download-rows';
import { useId, useRef } from 'react';
import { ArrowCounterClockwise, Checkerboard, ImageSquare } from '@phosphor-icons/react/dist/ssr';
import { Choice } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { DEFAULT_SETTINGS, FORMATS, FRAMES, PRESETS, SIZES, SOLIDS } from '../constants';
import type { Background, Settings, SizeId } from '../types';

interface StylePanelProps {
    settings: Settings;
    hasBackgroundImage: boolean;
    onChange: (change: Partial<Settings>) => void;
    onBackgroundImage: (file: File) => void;
    onReset: () => void;
}

const swatch =
    'relative grid size-11 cursor-pointer place-items-center rounded-lg border border-gray-300 has-checked:ring-2 has-checked:ring-ink has-checked:ring-offset-2 has-checked:ring-offset-surface has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2';

function RangeRow({
    label,
    value,
    max,
    unit,
    disabled,
    onChange,
}: {
    label: string;
    value: number;
    max: number;
    unit?: string;
    disabled?: boolean;
    onChange: (value: number) => void;
}) {
    const id = useId();
    return (
        <div className="space-y-1">
            <div className="flex items-baseline justify-between">
                <span id={id} className="text-sm font-medium text-ink">
                    {label}
                </span>
                <span className="font-mono text-xs text-gray-600">
                    {value}
                    {unit}
                </span>
            </div>
            <Slider
                aria-labelledby={id}
                min={0}
                max={max}
                step={1}
                value={[value]}
                disabled={disabled}
                onValueChange={([next]) => onChange(next)}
                className="py-3"
            />
        </div>
    );
}

export function StylePanel({ settings, hasBackgroundImage, onChange, onBackgroundImage, onReset }: StylePanelProps) {
    const fileInput = useRef<HTMLInputElement>(null);
    const urlId = useId();
    const sizeId = useId();
    const doubleId = useId();
    const { background, frame } = settings;
    const device = frame === 'phone' || frame === 'laptop';
    const isDefault = JSON.stringify(settings) === JSON.stringify(DEFAULT_SETTINGS);

    const option = (choice: Background, label: string, checked: boolean, color?: string, icon?: React.ReactNode) => (
        <label key={label} className={swatch} style={{ background: color }} title={label}>
            <input
                type="radio"
                name="background"
                className="sr-only"
                checked={checked}
                onChange={() => onChange({ background: choice })}
                aria-label={label}
            />
            {icon}
        </label>
    );

    return (
        <div className="space-y-5">
            <fieldset className="space-y-2">
                <legend className="mb-2 text-sm font-medium text-ink">Background</legend>
                <div className="flex flex-wrap gap-2.5">
                    {PRESETS.map((preset) =>
                        option(
                            { kind: 'preset', id: preset.id },
                            preset.label,
                            background.kind === 'preset' && background.id === preset.id,
                            `radial-gradient(circle at ${preset.washes[0].x * 100}% ${preset.washes[0].y * 100}%, ${preset.washes[0].color}, ${preset.base} 55%, ${preset.washes[1].color})`,
                        ),
                    )}
                    {option(
                        { kind: 'transparent' },
                        'Transparent',
                        background.kind === 'transparent',
                        undefined,
                        <Checkerboard className="size-5 text-gray-600" weight="bold" aria-hidden />,
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                        variant="outline"
                        size="sm"
                        className={cn('h-11', background.kind === 'image' && 'border-solid bg-washi-deep')}
                        aria-pressed={background.kind === 'image'}
                        onClick={() =>
                            hasBackgroundImage && background.kind !== 'image'
                                ? onChange({ background: { kind: 'image' } })
                                : fileInput.current?.click()
                        }
                    >
                        <ImageSquare className="mr-1.5 size-4" weight="bold" aria-hidden />
                        {background.kind === 'image' ? 'Change image' : 'Your image'}
                    </Button>
                    <input
                        ref={fileInput}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        aria-label="Choose a background image"
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) onBackgroundImage(file);
                            event.target.value = '';
                        }}
                    />
                </div>
            </fieldset>

            <div className="space-y-4 border-t border-dashed border-gray-200 pt-5">
                <Choice
                    legend="Frame"
                    name="frame"
                    options={FRAMES}
                    value={frame}
                    onChange={(next) => onChange({ frame: next })}
                />
                {frame === 'browser' && (
                    <div className="space-y-1">
                        <label htmlFor={urlId} className="text-sm font-medium text-ink">
                            Address in the bar
                        </label>
                        <Input
                            id={urlId}
                            className="h-11"
                            value={settings.url}
                            spellCheck={false}
                            onChange={(event) => onChange({ url: event.target.value })}
                        />
                    </div>
                )}
            </div>

            <div className="space-y-4 border-t border-dashed border-gray-200 pt-5">
                <div className="space-y-1">
                    <span id={sizeId} className="text-sm font-medium text-ink">
                        Size
                    </span>
                    <Select value={settings.size} onValueChange={(size) => onChange({ size: size as SizeId })}>
                        <SelectTrigger className="h-11" aria-labelledby={sizeId}>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {SIZES.map((size) => (
                                <SelectItem key={size.id} value={size.id} className="min-h-11">
                                    {size.label}
                                    {size.width > 0 && ` (${size.width} × ${size.height})`}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <details className="border-t border-dashed border-gray-200 pt-2">
                <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-ink focus-visible:ring-2 focus-visible:ring-primary">
                    More options
                </summary>
                <div className="space-y-4 pt-2">
                    <fieldset className="space-y-2">
                        <legend className="mb-2 text-sm font-medium text-ink">Plain colour</legend>
                        <div className="flex flex-wrap gap-2.5">
                            {SOLIDS.map((solid) =>
                                option(
                                    { kind: 'solid', color: solid.color },
                                    solid.label,
                                    background.kind === 'solid' && background.color === solid.color,
                                    solid.color,
                                ),
                            )}
                        </div>
                        <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
                            <input
                                type="color"
                                className="size-11 cursor-pointer rounded-lg border border-gray-300 bg-surface p-1 focus-visible:ring-2 focus-visible:ring-primary"
                                value={background.kind === 'solid' ? background.color : '#f4efe6'}
                                onChange={(event) =>
                                    onChange({ background: { kind: 'solid', color: event.target.value } })
                                }
                            />
                            Any colour
                        </label>
                    </fieldset>
                    {frame !== 'none' && (
                        <Choice
                            legend="Frame colour"
                            name="frame-theme"
                            options={[
                                ['light', 'Light'],
                                ['dark', 'Dark'],
                            ]}
                            value={settings.frameTheme}
                            onChange={(frameTheme) => onChange({ frameTheme })}
                        />
                    )}
                    <RangeRow
                        label="Padding"
                        value={settings.padding}
                        max={25}
                        unit="%"
                        onChange={(padding) => onChange({ padding })}
                    />
                    {!device && (
                        <RangeRow
                            label="Corner radius"
                            value={settings.radius}
                            max={60}
                            onChange={(radius) => onChange({ radius })}
                        />
                    )}
                    <RangeRow
                        label="Shadow"
                        value={settings.shadow}
                        max={100}
                        unit="%"
                        onChange={(shadow) => onChange({ shadow })}
                    />
                    <Choice
                        legend="Save as"
                        name="format"
                        options={FORMATS}
                        value={settings.format}
                        onChange={(format) => onChange({ format })}
                    />
                    {settings.format === 'image/jpeg' && <DownloadRows ids={['mozjpeg']} compact />}
                    {settings.format !== 'image/png' && (
                        <RangeRow
                            label="Quality"
                            value={Math.round(settings.quality * 100)}
                            max={100}
                            unit="%"
                            onChange={(quality) => onChange({ quality: Math.max(40, quality) / 100 })}
                        />
                    )}
                    <label
                        htmlFor={doubleId}
                        className="flex min-h-11 cursor-pointer items-center justify-between gap-3"
                    >
                        <span className="text-sm font-medium text-ink">2× size, for sharp screens</span>
                        <Switch
                            id={doubleId}
                            checked={settings.double}
                            onCheckedChange={(double) => onChange({ double })}
                        />
                    </label>
                </div>
            </details>

            {!isDefault && (
                <Button variant="ghost" size="sm" className="h-11" onClick={onReset}>
                    <ArrowCounterClockwise className="mr-1.5 size-4" weight="bold" aria-hidden />
                    Reset to defaults
                </Button>
            )}
        </div>
    );
}
