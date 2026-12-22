'use client';

import { useId, useState } from 'react';
import { QRConfig } from '../types';
import { QR_ERROR_LEVELS } from '../constants';
import { Choices } from '@/components/tools/spread';
import { CheckRow, ColorText, SliderRow } from '@/features/box-shadow/components/css-sheet';

const TABS = [
    { value: 'design', label: 'Design' },
    { value: 'frame', label: 'Frame' },
    { value: 'options', label: 'Options' },
] as const;

const DOT_STYLES = [
    { value: 'square', label: 'Square' },
    { value: 'rounded', label: 'Rounded' },
    { value: 'dots', label: 'Dots' },
] as const;

const CORNER_STYLES = [
    { value: 'square', label: 'Square' },
    { value: 'rounded', label: 'Rounded' },
    { value: 'extra-rounded', label: 'Extra rounded' },
] as const;

const FRAME_STYLES = [
    { value: 'none', label: 'None' },
    { value: 'simple', label: 'Simple' },
    { value: 'modern', label: 'Modern' },
    { value: 'badge', label: 'Badge' },
] as const;

const DEFAULT_GRADIENT = { startColor: '#000000', endColor: '#0EA5E9', rotation: 45 };

interface QrCustomizerProps {
    config: QRConfig;
    onChange: (updates: Partial<QRConfig>) => void;
}

export function QrCustomizer({ config, onChange }: QrCustomizerProps) {
    const [activeTab, setActiveTab] = useState<(typeof TABS)[number]['value']>('design');
    const groupName = useId();
    const gradient = config.gradient;
    const frame = config.frame;

    return (
        <div className="space-y-5 border-t border-dashed border-gray-300 pt-3">
            <Choices
                legend="Customize"
                name={`${groupName}tab`}
                value={activeTab}
                options={TABS}
                onChange={setActiveTab}
            />

            {activeTab === 'design' && (
                <div className="space-y-5">
                    <Choices
                        legend="Dots style"
                        showLegend
                        name={`${groupName}dots`}
                        value={config.dotStyle ?? 'square'}
                        options={DOT_STYLES}
                        onChange={(dotStyle) => onChange({ dotStyle })}
                    />
                    <Choices
                        legend="Corners style"
                        showLegend
                        name={`${groupName}corners`}
                        value={config.cornerStyle ?? 'square'}
                        options={CORNER_STYLES}
                        onChange={(cornerStyle) => onChange({ cornerStyle })}
                    />
                    <CheckRow
                        label="Use gradient"
                        checked={!!gradient?.enabled}
                        onChange={(enabled) =>
                            onChange({
                                fgColor: enabled ? config.fgColor : '#000000',
                                gradient: { ...(gradient || DEFAULT_GRADIENT), enabled },
                            })
                        }
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                        {gradient?.enabled ? (
                            <>
                                <ColorText
                                    label="Start color"
                                    value={gradient.startColor}
                                    onChange={(startColor) => onChange({ gradient: { ...gradient, startColor } })}
                                />
                                <ColorText
                                    label="End color"
                                    value={gradient.endColor}
                                    onChange={(endColor) => onChange({ gradient: { ...gradient, endColor } })}
                                />
                            </>
                        ) : (
                            <ColorText
                                label="Foreground"
                                value={config.fgColor}
                                onChange={(fgColor) => onChange({ fgColor })}
                            />
                        )}
                        <ColorText
                            label={gradient?.enabled ? 'Background color' : 'Background'}
                            value={config.bgColor}
                            onChange={(bgColor) => onChange({ bgColor })}
                        />
                    </div>
                    {gradient?.enabled && (
                        <SliderRow
                            label="Gradient rotation"
                            shown={`${gradient.rotation}°`}
                            value={gradient.rotation}
                            min={0}
                            max={360}
                            onChange={(rotation) => onChange({ gradient: { ...gradient, rotation } })}
                        />
                    )}
                    <CheckRow
                        label="Custom corner colors"
                        checked={!!config.cornerColor}
                        onChange={(on) =>
                            onChange({
                                cornerColor: on ? '#000000' : undefined,
                                cornerDotColor: on ? '#000000' : undefined,
                            })
                        }
                    />
                    {config.cornerColor && (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <ColorText
                                label="Outer corner color"
                                value={config.cornerColor}
                                onChange={(cornerColor) => onChange({ cornerColor })}
                            />
                            <ColorText
                                label="Inner corner color"
                                value={config.cornerDotColor ?? '#000000'}
                                onChange={(cornerDotColor) => onChange({ cornerDotColor })}
                            />
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'frame' && (
                <div className="space-y-5">
                    <Choices
                        legend="Frame style"
                        showLegend
                        name={`${groupName}frame`}
                        value={frame?.style ?? 'none'}
                        options={FRAME_STYLES}
                        onChange={(style) =>
                            onChange({ frame: { ...(frame || { text: 'SCAN ME', color: '#000000' }), style } })
                        }
                    />
                    {frame && frame.style !== 'none' && (
                        <>
                            <label className="block space-y-1">
                                <span className="text-ink">Frame text</span>
                                <input
                                    id="qr-frame-text"
                                    type="text"
                                    maxLength={24}
                                    value={frame.text}
                                    onChange={(e) => onChange({ frame: { ...frame, text: e.target.value } })}
                                    className="field"
                                    placeholder="Scan me"
                                />
                            </label>
                            <ColorText
                                label="Frame color"
                                value={frame.color}
                                onChange={(color) => onChange({ frame: { ...frame, color } })}
                            />
                        </>
                    )}
                </div>
            )}

            {activeTab === 'options' && (
                <div className="space-y-4">
                    <label className="block space-y-1">
                        <span className="text-ink">Error correction level</span>
                        <select
                            id="qr-error-level"
                            value={config.level}
                            onChange={(e) => {
                                const level = QR_ERROR_LEVELS.find((l) => l.value === e.target.value)?.value;
                                if (level) onChange({ level });
                            }}
                            className="field"
                        >
                            {QR_ERROR_LEVELS.map((level) => (
                                <option key={level.value} value={level.value}>
                                    {level.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <p className="text-gray-600">
                        Higher levels survive more damage but look denser. Use High with a logo
                    </p>
                    <CheckRow
                        label="Include white margin"
                        checked={config.includeMargin}
                        onChange={(includeMargin) => onChange({ includeMargin })}
                    />
                </div>
            )}
        </div>
    );
}
