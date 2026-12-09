'use client';

import { useState } from 'react';
import { QRConfig } from '../types';
import { QR_ERROR_LEVELS } from '../constants';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { FrameCorners, Sliders, Palette } from '@phosphor-icons/react/dist/ssr';
import { Slider } from '@/components/ui/slider';

interface QrCustomizerProps {
    config: QRConfig;
    onChange: (updates: Partial<QRConfig>) => void;
}

export function QrCustomizer({ config, onChange }: QrCustomizerProps) {
    const [activeTab, setActiveTab] = useState<'design' | 'frame' | 'options'>('design');

    const tabs = [
        { id: 'design', label: 'Design', icon: Palette },
        { id: 'frame', label: 'Frame', icon: FrameCorners },
        { id: 'options', label: 'Options', icon: Sliders },
    ] as const;

    return (
        <div className="space-y-6">
            {/* Tabs */}
            <div className="flex rounded-full bg-washi-deep p-1">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            aria-pressed={activeTab === tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                                'flex-1 flex min-h-10 items-center justify-center gap-2 rounded-full px-2 text-sm font-medium transition-colors',
                                activeTab === tab.id ? 'bg-solid text-white' : 'text-gray-600 hover:text-ink',
                            )}
                        >
                            <Icon weight="bold" className="w-4 h-4" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className="min-h-[300px]">
                {activeTab === 'design' && (
                    <div className="space-y-6">
                        {/* Shapes Section */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-semibold text-ink">Shapes</h3>

                            <div className="space-y-3">
                                <div className="space-y-2">
                                    <Label className="text-xs">Dots style</Label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {(['square', 'rounded', 'dots'] as const).map((style) => (
                                            <button
                                                key={style}
                                                onClick={() => onChange({ dotStyle: style })}
                                                className={cn(
                                                    'min-h-11 rounded-full px-3 text-sm font-medium transition-colors',
                                                    config.dotStyle === style
                                                        ? 'bg-solid text-white'
                                                        : 'bg-washi-deep text-ink hover:bg-primary-100',
                                                )}
                                            >
                                                {style.charAt(0).toUpperCase() + style.slice(1)}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-xs">Corners style</Label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {(['square', 'rounded', 'extra-rounded'] as const).map((style) => (
                                            <button
                                                key={style}
                                                onClick={() => onChange({ cornerStyle: style })}
                                                className={cn(
                                                    'min-h-11 rounded-full px-3 text-sm font-medium transition-colors',
                                                    config.cornerStyle === style
                                                        ? 'bg-solid text-white'
                                                        : 'bg-washi-deep text-ink hover:bg-primary-100',
                                                )}
                                            >
                                                {style
                                                    .split('-')
                                                    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                                                    .join(' ')}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Colors Section */}
                        <div className="space-y-4 pt-4 border-t border-gray-200">
                            <h3 className="text-sm font-semibold text-ink">Colors</h3>

                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <Label>Use gradient</Label>
                                    <input
                                        type="checkbox"
                                        checked={config.gradient?.enabled}
                                        onChange={(e) => {
                                            const isEnabled = e.target.checked;
                                            onChange({
                                                fgColor: isEnabled ? config.fgColor : '#000000',
                                                gradient: {
                                                    ...(config.gradient || {
                                                        startColor: '#000000',
                                                        endColor: '#0EA5E9',
                                                        rotation: 45,
                                                    }),
                                                    enabled: isEnabled,
                                                },
                                            });
                                        }}
                                        className="h-5 w-5 accent-primary"
                                    />
                                </div>

                                {config.gradient?.enabled ? (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label className="text-xs">Start color</Label>
                                                <div className="flex gap-2">
                                                    <input
                                                        type="color"
                                                        value={config.gradient.startColor}
                                                        onChange={(e) =>
                                                            onChange({
                                                                gradient: {
                                                                    ...config.gradient!,
                                                                    startColor: e.target.value,
                                                                },
                                                            })
                                                        }
                                                        className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-gray-300 bg-surface p-1"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={config.gradient.startColor}
                                                        onChange={(e) =>
                                                            onChange({
                                                                gradient: {
                                                                    ...config.gradient!,
                                                                    startColor: e.target.value,
                                                                },
                                                            })
                                                        }
                                                        className="field min-w-0 flex-1 font-mono text-sm"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs">End color</Label>
                                                <div className="flex gap-2">
                                                    <input
                                                        type="color"
                                                        value={config.gradient.endColor}
                                                        onChange={(e) =>
                                                            onChange({
                                                                gradient: {
                                                                    ...config.gradient!,
                                                                    endColor: e.target.value,
                                                                },
                                                            })
                                                        }
                                                        className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-gray-300 bg-surface p-1"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={config.gradient.endColor}
                                                        onChange={(e) =>
                                                            onChange({
                                                                gradient: {
                                                                    ...config.gradient!,
                                                                    endColor: e.target.value,
                                                                },
                                                            })
                                                        }
                                                        className="field min-w-0 flex-1 font-mono text-sm"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs">
                                                Gradient rotation ({config.gradient.rotation}°)
                                            </Label>
                                            <Slider
                                                aria-label="Gradient rotation"
                                                min={0}
                                                max={360}
                                                value={[config.gradient.rotation]}
                                                onValueChange={([v]) =>
                                                    onChange({
                                                        gradient: {
                                                            ...config.gradient!,
                                                            rotation: v,
                                                        },
                                                    })
                                                }
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs">Background color</Label>
                                            <div className="flex gap-2">
                                                <input
                                                    type="color"
                                                    value={config.bgColor}
                                                    onChange={(e) => onChange({ bgColor: e.target.value })}
                                                    className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-gray-300 bg-surface p-1"
                                                />
                                                <input
                                                    type="text"
                                                    value={config.bgColor}
                                                    onChange={(e) => onChange({ bgColor: e.target.value })}
                                                    className="field min-w-0 flex-1 font-mono text-sm"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label className="text-xs">Foreground</Label>
                                            <div className="flex gap-2">
                                                <input
                                                    type="color"
                                                    value={config.fgColor}
                                                    onChange={(e) => onChange({ fgColor: e.target.value })}
                                                    className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-gray-300 bg-surface p-1"
                                                />
                                                <input
                                                    type="text"
                                                    value={config.fgColor}
                                                    onChange={(e) => onChange({ fgColor: e.target.value })}
                                                    className="field min-w-0 flex-1 font-mono text-sm"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs">Background</Label>
                                            <div className="flex gap-2">
                                                <input
                                                    type="color"
                                                    value={config.bgColor}
                                                    onChange={(e) => onChange({ bgColor: e.target.value })}
                                                    className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-gray-300 bg-surface p-1"
                                                />
                                                <input
                                                    type="text"
                                                    value={config.bgColor}
                                                    onChange={(e) => onChange({ bgColor: e.target.value })}
                                                    className="field min-w-0 flex-1 font-mono text-sm"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="pt-4 border-t border-gray-200 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-xs font-semibold">Custom corner colors</Label>
                                        <input
                                            type="checkbox"
                                            checked={!!config.cornerColor}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    onChange({ cornerColor: '#000000', cornerDotColor: '#000000' });
                                                } else {
                                                    onChange({ cornerColor: undefined, cornerDotColor: undefined });
                                                }
                                            }}
                                            className="h-5 w-5 accent-primary"
                                        />
                                    </div>

                                    {config.cornerColor && (
                                        <div className="grid grid-cols-1 gap-3">
                                            <div className="space-y-1.5">
                                                <Label className="text-xs text-gray-600 font-semibold">
                                                    Outer corner color
                                                </Label>
                                                <div className="flex gap-2">
                                                    <input
                                                        type="color"
                                                        value={config.cornerColor}
                                                        onChange={(e) => onChange({ cornerColor: e.target.value })}
                                                        className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-gray-300 bg-surface p-1"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={config.cornerColor}
                                                        onChange={(e) => onChange({ cornerColor: e.target.value })}
                                                        className="field min-w-0 flex-1 font-mono text-sm"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="text-xs text-gray-600 font-semibold">
                                                    Inner corner color
                                                </Label>
                                                <div className="flex gap-2">
                                                    <input
                                                        type="color"
                                                        value={config.cornerDotColor}
                                                        onChange={(e) => onChange({ cornerDotColor: e.target.value })}
                                                        className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-gray-300 bg-surface p-1"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={config.cornerDotColor}
                                                        onChange={(e) => onChange({ cornerDotColor: e.target.value })}
                                                        className="field min-w-0 flex-1 font-mono text-sm"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'frame' && (
                    <div className="space-y-6">
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label>Frame style</Label>
                                <div className="grid grid-cols-2 gap-2">
                                    {(['none', 'simple', 'modern', 'badge'] as const).map((style) => (
                                        <button
                                            key={style}
                                            onClick={() =>
                                                onChange({
                                                    frame: {
                                                        ...(config.frame || { text: 'SCAN ME', color: '#000000' }),
                                                        style,
                                                    },
                                                })
                                            }
                                            className={cn(
                                                'min-h-11 rounded-full px-3 text-sm font-medium transition-colors',
                                                config.frame?.style === style
                                                    ? 'bg-solid text-white'
                                                    : 'bg-washi-deep text-ink hover:bg-primary-100',
                                            )}
                                        >
                                            {style.charAt(0).toUpperCase() + style.slice(1)}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {config.frame?.style !== 'none' && (
                                <>
                                    <div className="space-y-2">
                                        <Label htmlFor="qr-frame-text">Frame text</Label>
                                        <input
                                            id="qr-frame-text"
                                            type="text"
                                            maxLength={24}
                                            value={config.frame?.text ?? ''}
                                            onChange={(e) =>
                                                onChange({
                                                    frame: { ...config.frame!, text: e.target.value },
                                                })
                                            }
                                            className="field text-sm"
                                            placeholder="ENTER TEXT"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="qr-frame-color">Frame color</Label>
                                        <div className="flex gap-2">
                                            <input
                                                id="qr-frame-color"
                                                type="color"
                                                value={config.frame?.color ?? '#000000'}
                                                onChange={(e) =>
                                                    onChange({
                                                        frame: { ...config.frame!, color: e.target.value },
                                                    })
                                                }
                                                className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border border-gray-300 bg-surface p-1"
                                            />
                                            <input
                                                type="text"
                                                aria-label="Frame color hex"
                                                value={config.frame?.color ?? '#000000'}
                                                onChange={(e) =>
                                                    onChange({
                                                        frame: { ...config.frame!, color: e.target.value },
                                                    })
                                                }
                                                className="field min-w-0 flex-1 font-mono text-sm"
                                            />
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'options' && (
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="qr-error-level">Error correction level</Label>
                            <select
                                id="qr-error-level"
                                value={config.level}
                                onChange={(e) => {
                                    const level = QR_ERROR_LEVELS.find((l) => l.value === e.target.value)?.value;
                                    if (level) onChange({ level });
                                }}
                                className="field text-sm"
                            >
                                {QR_ERROR_LEVELS.map((level) => (
                                    <option key={level.value} value={level.value}>
                                        {level.label}
                                    </option>
                                ))}
                            </select>
                            <p className="text-xs text-gray-600">
                                Higher levels survive more damage but look denser; use High with a logo
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="qr-include-margin">Margin</Label>
                            <div className="flex items-center gap-2">
                                <input
                                    id="qr-include-margin"
                                    type="checkbox"
                                    checked={config.includeMargin}
                                    onChange={(e) => onChange({ includeMargin: e.target.checked })}
                                    className="h-5 w-5 accent-primary"
                                />
                                <span className="text-sm text-gray-700">Include white margin</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
